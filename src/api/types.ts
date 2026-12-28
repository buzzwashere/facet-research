import type { Place } from './near'

export type Priority = 'high' | 'medium' | 'low'

export interface NewsReport {
  id: string
  type: string
  title: string
  abstract: string
  keywords: string[]
  priority: Priority
  people: string[]
  source: string
  /** ISO 8601, UTC */
  publishedAt: string
  /** `name` is null for events that only have coordinates. */
  location: { name: string | null; lat: number; lon: number }
  /** Facts that only this type of report has, such as `sport`. See categories.ts. */
  details: Record<string, string>
}

export interface FacetOption {
  value: string
  label: string
  /** How many results have this value, given the other filters. */
  count: number
}

interface FacetBase {
  key: string
  label: string
}

/** Checkbox list. `any` means values are ORed together, `all` means ANDed. */
export interface TermsFacet extends FacetBase {
  type: 'terms'
  match: 'any' | 'all'
  options: FacetOption[]
}

/** Pick one, such as "Last 7 days". */
export interface SingleFacet extends FacetBase {
  type: 'single'
  options: FacetOption[]
  /** Also takes a start and end date. See dates.ts for the value format. */
  customDates: boolean
}

/** Distance from a point. See near.ts for the value format. */
export interface NearFacet extends FacetBase {
  type: 'near'
  places: Place[]
  radiiKm: number[]
}

export type Facet = TermsFacet | SingleFacet | NearFacet

/** Selected values by facet key. An absent key means the facet is not filtered. */
export type Filters = Record<string, string[]>

export type SortKey = 'newest' | 'oldest' | 'priority'

export interface SearchRequest {
  q: string
  filters: Filters
  sort: SortKey
  page: number
}

export interface SearchResponse {
  items: NewsReport[]
  total: number
  page: number
  pageSize: number
  facets: Facet[]
}

export interface SuggestedFilter {
  key: string
  value: string
  label: string
  facetLabel: string
}

export interface Suggestion {
  /** One filter, or several when the text named several. */
  filters: SuggestedFilter[]
  /** What is left of the typed text once these filters are taken out. */
  remainingText: string
  /** The result total if the user picks this. */
  count: number
}

export interface SuggestResponse {
  /** The text these suggestions are for. */
  text: string
  /** The result total for a plain text search instead. */
  textCount: number
  suggestions: Suggestion[]
}
