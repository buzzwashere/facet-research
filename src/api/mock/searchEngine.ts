import type { Facet, Filters, NewsReport, SearchRequest, SearchResponse, SortKey } from '../types'
import { CATEGORY_FACETS, pruneFilters } from '../categories'
import { isInRange, parseDateRange } from '../dates'
import { distanceKm, parseNear, RADII_KM, type Place } from '../near'
import { normalizeWords } from './text'

/** Pure query logic: what a search backend would do with the request. */

export interface FacetDef {
  key: string
  label: string
  /** The word people type for this facet, as in "high priority". */
  noun: string
  type: Facet['type']
  match: 'any' | 'all'
  /** Every value in the catalog, in display order. Empty for "near". */
  options: (table: NewsReport[]) => { value: string; label: string }[]
  has: (item: NewsReport, value: string, now: number) => boolean
  /** Set when only this report type has the facet. */
  onlyForType?: string
}

const DAY_MS = 86_400_000

/** Distinct values, most common first. */
function byFrequency(table: NewsReport[], values: (item: NewsReport) => string[]) {
  const counts = new Map<string, number>()
  for (const value of table.flatMap(values)) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .map(([value]) => ({ value, label: value }))
}

const placeNames = (item: NewsReport) => (item.location.name ? [item.location.name] : [])

export const FACETS: FacetDef[] = [
  {
    key: 'type',
    label: 'Type',
    noun: 'type',
    type: 'terms',
    match: 'any',
    options: (table) => byFrequency(table, (i) => [i.type]),
    has: (i, value) => i.type === value,
  },
  ...CATEGORY_FACETS.map(
    ({ key, label, type }): FacetDef => ({
      key,
      label,
      noun: label.toLowerCase(),
      type: 'terms',
      match: 'any',
      options: (table) => byFrequency(table, (i) => (i.details[key] ? [i.details[key]] : [])),
      has: (i, value) => i.details[key] === value,
      onlyForType: type,
    }),
  ),
  {
    key: 'location',
    label: 'Location',
    noun: 'location',
    type: 'terms',
    match: 'any',
    options: (table) => byFrequency(table, placeNames),
    has: (i, value) => i.location.name === value,
  },
  {
    key: 'near',
    label: 'Distance',
    noun: 'near',
    type: 'near',
    match: 'any',
    options: () => [],
    has: (i, value) => {
      const near = parseNear(value)
      return !near || distanceKm(near, i.location) <= near.km
    },
  },
  {
    key: 'priority',
    label: 'Priority',
    noun: 'priority',
    type: 'terms',
    match: 'any',
    options: () => [
      { value: 'high', label: 'High' },
      { value: 'medium', label: 'Medium' },
      { value: 'low', label: 'Low' },
    ],
    has: (i, value) => i.priority === value,
  },
  {
    key: 'published',
    label: 'Published Date',
    noun: 'published',
    type: 'single',
    match: 'any',
    options: () => [
      { value: '1', label: 'Last 24 hours' },
      { value: '7', label: 'Last 7 days' },
      { value: '30', label: 'Last 30 days' },
    ],
    has: (i, value, now) => {
      const range = parseDateRange(value)
      if (range) return isInRange(i.publishedAt.slice(0, 10), range)
      return now - Date.parse(i.publishedAt) <= Number(value) * DAY_MS
    },
  },
  // A report has many people and keywords, so picking two means "has both".
  {
    key: 'people',
    label: 'People',
    noun: 'person',
    type: 'terms',
    match: 'all',
    options: (table) => byFrequency(table, (i) => i.people),
    has: (i, value) => i.people.includes(value),
  },
  {
    key: 'keywords',
    label: 'Keywords',
    noun: 'keyword',
    type: 'terms',
    match: 'all',
    options: (table) => byFrequency(table, (i) => i.keywords),
    has: (i, value) => i.keywords.includes(value),
  },
  {
    key: 'source',
    label: 'Source',
    noun: 'source',
    type: 'terms',
    match: 'any',
    options: (table) => byFrequency(table, (i) => [i.source]),
    has: (i, value) => i.source === value,
  },
]

export function listPlaces(table: NewsReport[]): Place[] {
  const places = new Map<string, Place>()
  for (const { location } of table) {
    if (location.name) places.set(location.name, { ...location, name: location.name })
  }
  return [...places.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** The sample data does not age, so "now" is when the newest report came out. */
export const nowFor = (table: NewsReport[]) =>
  Math.max(0, ...table.map((item) => Date.parse(item.publishedAt)))

const wordCache = new WeakMap<NewsReport, string[]>()

function wordsOf(item: NewsReport): string[] {
  let words = wordCache.get(item)
  if (!words) {
    const { title, abstract, type, source, keywords, people, location, details } = item
    words = normalizeWords(
      [
        title,
        abstract,
        type,
        source,
        location.name ?? '',
        ...keywords,
        ...people,
        ...Object.values(details),
      ].join(' '),
    )
    wordCache.set(item, words)
  }
  return words
}

/** Every typed word must start some word of the report. */
function matchText(table: NewsReport[], q: string): NewsReport[] {
  const typed = normalizeWords(q)
  return table.filter((item) => typed.every((t) => wordsOf(item).some((w) => w.startsWith(t))))
}

/** Items that pass every facet, optionally leaving one out. */
function applyFilters(items: NewsReport[], filters: Filters, now: number, exceptKey?: string) {
  const active = FACETS.filter((def) => def.key !== exceptKey && filters[def.key]?.length)
  return items.filter((item) =>
    active.every((def) => {
      const selected = filters[def.key] ?? []
      return def.match === 'all'
        ? selected.every((value) => def.has(item, value, now))
        : selected.some((value) => def.has(item, value, now))
    }),
  )
}

export function countResults(table: NewsReport[], q: string, filters: Filters): number {
  return applyFilters(matchText(table, q), filters, nowFor(table)).length
}

function buildFacet(
  def: FacetDef,
  table: NewsReport[],
  textMatches: NewsReport[],
  filters: Filters,
  now: number,
): Facet {
  const { key, label, type, match } = def
  if (type === 'near') return { type, key, label, places: listPlaces(table), radiiKm: RADII_KM }

  // ORed facets ignore their own selection when counting. Otherwise picking one
  // city would drop every other city to 0. ANDed facets keep it, because each
  // extra value narrows the set further.
  // Choosing another type also drops filters that only fit the current one.
  const others = key === 'type' ? pruneFilters({ ...filters, type: [] }) : filters
  const base = applyFilters(textMatches, others, now, match === 'all' ? undefined : key)
  const options = def.options(table).map((option) => ({
    ...option,
    count: base.filter((item) => def.has(item, option.value, now)).length,
  }))
  return type === 'single'
    ? { type, key, label, options, customDates: key === 'published' }
    : { type, key, label, match, options }
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }
const newestFirst = (a: NewsReport, b: NewsReport) => b.publishedAt.localeCompare(a.publishedAt)

const SORTERS: Record<SortKey, (a: NewsReport, b: NewsReport) => number> = {
  newest: newestFirst,
  oldest: (a, b) => newestFirst(b, a),
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || newestFirst(a, b),
}

/** Sorts and cuts out one page. A page past the end becomes the last page. */
export function paginate(matches: NewsReport[], sort: SortKey, page: number, pageSize: number) {
  const pageCount = pageSize ? Math.max(1, Math.ceil(matches.length / pageSize)) : 1
  const actualPage = Math.min(page, pageCount)
  return {
    items: [...matches].sort(SORTERS[sort]).slice((actualPage - 1) * pageSize, actualPage * pageSize),
    total: matches.length,
    page: actualPage,
    pageSize,
  }
}

/** The filter sections as the layouts show them: the date first, then the order of FACETS. */
const SECTIONS = [
  ...FACETS.filter((def) => def.key === 'published'),
  ...FACETS.filter((def) => def.key !== 'published'),
]

export function runSearch(
  table: NewsReport[],
  request: SearchRequest,
  pageSize: number,
): SearchResponse {
  const now = nowFor(table)
  const textMatches = matchText(table, request.q)
  const matches = applyFilters(textMatches, request.filters, now)
  const { type: types = [] } = request.filters
  const applicable = SECTIONS.filter(
    ({ onlyForType }) => !onlyForType || (types.length === 1 && types[0] === onlyForType),
  )

  return {
    ...paginate(matches, request.sort, request.page, pageSize),
    facets: applicable.map((def) => buildFacet(def, table, textMatches, request.filters, now)),
  }
}
