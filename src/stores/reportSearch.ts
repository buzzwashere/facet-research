import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { pruneFilters } from '@/api/categories'
import { describeDateRange, parseDateRange } from '@/api/dates'
import { describeNear } from '@/api/near'
import { searchReports, suggestFilters } from '@/api/reports'
import { DEFAULT_SORT, fromQuery, queryKey, toQuery } from '@/api/searchParams'
import type {
  Facet,
  Filters,
  SearchRequest,
  SortKey,
  Suggestion,
} from '@/api/types'
import { latestOnly, useResults } from './results'

export interface ActiveFilter {
  key: string
  value: string
  label: string
}

function describe(facet: Facet | undefined, value: string): string {
  if (!facet) return value
  if (facet.type === 'near') return describeNear(value, facet.places)
  const range = facet.type === 'single' ? parseDateRange(value) : null
  if (range) return describeDateRange(range)
  const label = facet.options.find((o) => o.value === value)?.label ?? value
  // "High" says little on its own in a row of chips.
  return facet.key === 'priority' ? `${label} priority` : label
}

/** Shared by every layout. Components never call the API themselves. */
export const useReportSearchStore = defineStore('reportSearch', () => {
  // What the user asked for
  const q = ref('')
  const filters = ref<Filters>({})
  const sort = ref<SortKey>(DEFAULT_SORT)
  const page = ref(1)

  /** The last custom dates used, to start from when Custom is picked again. */
  const lastDates = ref('')
  function rememberDates(value: string | undefined) {
    if (value && parseDateRange(value)) lastDates.value = value
  }
  watch(() => filters.value.published?.[0], rememberDates)

  const request = computed<SearchRequest>(() => ({
    q: q.value,
    filters: filters.value,
    sort: sort.value,
    page: page.value,
  }))
  const query = computed(() => toQuery(request.value))
  const key = computed(() => queryKey(query.value))

  // What the API answered
  const results = useResults(page, (signal, pageSize) =>
    searchReports(request.value, { pageSize, signal }),
  )
  const facets = computed(() => results.response.value?.facets ?? [])

  const activeFilters = computed<ActiveFilter[]>(() =>
    Object.entries(filters.value).flatMap(([facetKey, values]) => {
      const facet = facets.value.find((f) => f.key === facetKey)
      return values.map((value) => ({ key: facetKey, value, label: describe(facet, value) }))
    }),
  )

  /**
   * Counts for filters that are not applied yet, for "Show 24 reports" buttons.
   * Resolves to null when a newer preview replaced this one.
   */
  const preview = latestOnly((signal, draft: Filters) =>
    searchReports({ ...request.value, filters: draft, page: 1 }, { pageSize: 0, signal }),
  )

  /** Filters that match what is being typed. Resolves to null when replaced. */
  const suggest = latestOnly((signal, text: string) => suggestFilters(text, filters.value, signal))

  // Changing what is searched always returns to page 1.
  function setFilters(next: Filters) {
    filters.value = pruneFilters(next)
    page.value = 1
  }

  function setFilter(facetKey: string, values: string[]) {
    setFilters({ ...filters.value, [facetKey]: values })
  }

  function removeFilter(filter: ActiveFilter) {
    const values = filters.value[filter.key] ?? []
    setFilter(
      filter.key,
      values.filter((v) => v !== filter.value),
    )
  }

  function clearFilters() {
    setFilters({})
  }

  function clearAll() {
    setText('')
    clearFilters()
  }

  function setPage(next: number) {
    page.value = next
  }

  function setText(text: string) {
    q.value = text.trim()
    page.value = 1
  }

  function applySuggestion(suggestion: Suggestion) {
    const next = { ...filters.value }
    for (const { key: facetKey, value } of suggestion.filters) {
      const holdsMany = facets.value.find((f) => f.key === facetKey)?.type === 'terms'
      next[facetKey] = holdsMany ? [...new Set([...(next[facetKey] ?? []), value])] : [value]
    }
    setFilters(next)
    setText(suggestion.remainingText)
  }

  function setSort(next: SortKey) {
    sort.value = next
    page.value = 1
  }

  function loadFromQuery(routeQuery: Record<string, unknown>) {
    const next = fromQuery(routeQuery)
    q.value = next.q
    filters.value = next.filters
    sort.value = next.sort
    page.value = next.page
  }

  return {
    q,
    filters,
    sort,
    page,
    ...results,
    facets,
    query,
    key,
    activeFilters,
    lastDates,
    rememberDates,
    preview,
    suggest,
    setFilters,
    setFilter,
    removeFilter,
    clearFilters,
    clearAll,
    setPage,
    setText,
    applySuggestion,
    setSort,
    loadFromQuery,
  }
})
