import { apiRequest } from './client'
import type { FieldInfo, RuleGroup, SavedSearch } from './rules'
import { DEFAULT_SORT, toQuery, toSearchParams } from './searchParams'
import type { Filters, SearchRequest, SearchResponse, SortKey, SuggestResponse } from './types'

/** GET /api/reports */
export function searchReports(
  request: SearchRequest,
  options: { pageSize: number; signal?: AbortSignal },
): Promise<SearchResponse> {
  const params = toSearchParams(toQuery(request))
  params.set('pageSize', String(options.pageSize))
  return apiRequest('GET', '/api/reports', { params, signal: options.signal })
}

/** GET /api/reports/suggest. `q` is the typed text, `filters` are those already applied. */
export function suggestFilters(
  q: string,
  filters: Filters,
  signal?: AbortSignal,
): Promise<SuggestResponse> {
  const params = toSearchParams(toQuery({ q, filters, sort: DEFAULT_SORT, page: 1 }))
  return apiRequest('GET', '/api/reports/suggest', { params, signal })
}

/** GET /api/reports/fields. What the query builder can ask about. */
export const listFields = (): Promise<FieldInfo[]> => apiRequest('GET', '/api/reports/fields')

/** POST /api/reports/query. Null rules return every report. */
export function queryReports(
  body: { rules: RuleGroup | null; sort: SortKey; page: number; pageSize: number },
  signal?: AbortSignal,
): Promise<SearchResponse> {
  return apiRequest('POST', '/api/reports/query', { body, signal })
}

/** /api/saved-searches */
export const savedSearches = {
  list: (): Promise<SavedSearch[]> => apiRequest('GET', '/api/saved-searches'),
  create: (search: Omit<SavedSearch, 'id'>): Promise<SavedSearch> =>
    apiRequest('POST', '/api/saved-searches', { body: search }),
  update: ({ id, ...search }: SavedSearch): Promise<SavedSearch> =>
    apiRequest('PUT', `/api/saved-searches/${encodeURIComponent(id)}`, { body: search }),
  remove: (id: string): Promise<void> =>
    apiRequest('DELETE', `/api/saved-searches/${encodeURIComponent(id)}`),
}
