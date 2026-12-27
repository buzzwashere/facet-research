import { CATEGORY_FACETS, pruneFilters } from './categories'
import type { Filters, SearchRequest, SortKey } from './types'

/** The page URL and the API request share this query string format. */
export const FACET_KEYS: string[] = [
  'type',
  ...CATEGORY_FACETS.map((f) => f.key),
  'location',
  'near',
  'priority',
  'published',
  'people',
  'keywords',
  'source',
]

export const SORT_OPTIONS: { value: SortKey; title: string }[] = [
  { value: 'newest', title: 'Newest first' },
  { value: 'oldest', title: 'Oldest first' },
  { value: 'priority', title: 'Highest priority' },
]

export const DEFAULT_SORT: SortKey = 'newest'

export type QueryRecord = Record<string, string | string[]>

/** Defaults are left out, so an unfiltered search has an empty query. */
export function toQuery(request: SearchRequest): QueryRecord {
  const query: QueryRecord = {}
  if (request.q) query.q = request.q
  for (const key of FACET_KEYS) {
    const values = request.filters[key]
    if (values?.length) query[key] = [...values].sort()
  }
  if (request.sort !== DEFAULT_SORT) query.sort = request.sort
  if (request.page > 1) query.page = String(request.page)
  return query
}

export function fromQuery(query: Record<string, unknown>): SearchRequest {
  const all = (key: string): string[] =>
    [query[key]].flat().filter((v): v is string => typeof v === 'string' && v !== '')

  const filters: Filters = {}
  for (const key of FACET_KEYS) {
    const values = all(key)
    if (values.length) filters[key] = [...new Set(values)]
  }
  const sort = SORT_OPTIONS.find((o) => o.value === all('sort')[0])?.value ?? DEFAULT_SORT
  const page = Math.max(1, Math.floor(Number(all('page')[0])) || 1)
  return { q: all('q')[0] ?? '', filters: pruneFilters(filters), sort, page }
}

export function toSearchParams(query: QueryRecord): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    for (const v of [value].flat()) params.append(key, v)
  }
  return params
}

/** Stable text form, for checking whether two searches are the same. */
export const queryKey = (query: QueryRecord): string => toSearchParams(query).toString()
