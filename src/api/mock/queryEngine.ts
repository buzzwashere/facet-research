import type { NewsReport, SearchResponse, SortKey } from '../types'
import { distanceKm, parseNear, RADII_KM } from '../near'
import { simplify, type Condition, type FieldInfo, type Rule, type RuleGroup } from '../rules'
import { FACETS, listPlaces, nowFor, paginate } from './searchEngine'

/** Runs query builder rules, as a backend would turn them into a WHERE clause. */

const DAY_MS = 86_400_000

const TEXT_FIELDS: Record<string, { label: string; read: (item: NewsReport) => string }> = {
  title: { label: 'Title', read: (i) => i.title },
  abstract: { label: 'Abstract', read: (i) => i.abstract },
}

export function listFields(table: NewsReport[]): FieldInfo[] {
  const empty = { options: [], places: [], radiiKm: [] }
  const byAlphabet = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label)

  const fromFacets = FACETS.map((def): FieldInfo => {
    const base = { ...empty, key: def.key, label: def.label }
    if (def.key === 'near') {
      return { ...base, kind: 'near', places: listPlaces(table), radiiKm: RADII_KM }
    }
    // Reads as a sentence here: "Published in the last 30 days".
    if (def.key === 'published') return { ...base, label: 'Published', kind: 'date' }
    const options = def.options(table)
    return {
      ...base,
      kind: def.match === 'all' ? 'list' : 'choice',
      options: def.key === 'priority' ? options : options.sort(byAlphabet),
    }
  })
  const fromText = Object.entries(TEXT_FIELDS).map(
    ([key, { label }]): FieldInfo => ({ ...empty, key, label, kind: 'text' }),
  )
  return [...fromFacets, ...fromText]
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function matchesCondition(item: NewsReport, condition: Condition, now: number): boolean {
  const { field, operator, values } = condition
  const [first = ''] = values
  const date = item.publishedAt.slice(0, 10)
  const has = (value: string) =>
    FACETS.find((def) => def.key === field)?.has(item, value, now) ?? false

  switch (operator) {
    case 'any':
      return values.some(has)
    case 'all':
      return values.every(has)
    case 'none':
      return !values.some(has)
    case 'contains':
    case 'notContains': {
      const found = plain(TEXT_FIELDS[field]?.read(item) ?? '').includes(plain(first.trim()))
      return found === (operator === 'contains')
    }
    case 'lastDays':
      return now - Date.parse(item.publishedAt) <= Number(first) * DAY_MS
    case 'onOrAfter':
      return date >= first
    case 'before':
      return date < first
    case 'within':
    case 'notWithin': {
      const near = parseNear(first)
      if (!near) return true
      return distanceKm(near, item.location) <= near.km === (operator === 'within')
    }
  }
}

function matchesRule(item: NewsReport, rule: Rule, now: number): boolean {
  if (rule.kind === 'condition') return matchesCondition(item, rule, now)
  return rule.match === 'all'
    ? rule.rules.every((r) => matchesRule(item, r, now))
    : rule.rules.some((r) => matchesRule(item, r, now))
}

export interface QueryRequest {
  /** Null finds every report. */
  rules: RuleGroup | null
  sort: SortKey
  page: number
  pageSize: number
}

export function runQuery(table: NewsReport[], request: QueryRequest): SearchResponse {
  const rules = request.rules && simplify(request.rules)
  const now = nowFor(table)
  const matches = rules ? table.filter((item) => matchesRule(item, rules, now)) : table
  return { ...paginate(matches, request.sort, request.page, request.pageSize), facets: [] }
}
