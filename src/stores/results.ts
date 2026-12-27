import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import type { NewsReport, SearchResponse, SortKey } from '@/api/types'
import { usePreferencesStore } from './preferences'

/** What the results panel needs from a store. */
export interface ResultsSource {
  readonly response: SearchResponse | null
  readonly loading: boolean
  readonly error: string | null
  readonly items: NewsReport[]
  readonly total: number
  readonly pageCount: number
  readonly page: number
  readonly sort: SortKey
  search: () => Promise<void>
  setSort: (sort: SortKey) => void
  setPage: (page: number) => void
  clearAll: () => void
}

/**
 * Wraps a request so that a new call cancels the one before it. The cancelled
 * call resolves to null.
 */
export function latestOnly<Args extends unknown[], Result>(
  run: (signal: AbortSignal, ...args: Args) => Promise<Result>,
) {
  let current: AbortController | undefined
  return async (...args: Args): Promise<Result | null> => {
    current?.abort()
    const mine = (current = new AbortController())
    try {
      const result = await run(mine.signal, ...args)
      return mine === current ? result : null
    } catch (error) {
      if (mine !== current) return null
      throw error
    }
  }
}

/** Results of a paged search, with loading and error state. For use inside a store. */
export function useResults(
  page: Ref<number>,
  run: (signal: AbortSignal, pageSize: number) => Promise<SearchResponse>,
) {
  const response = shallowRef<SearchResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const preferences = usePreferencesStore()
  const fetchResults = latestOnly((signal) => run(signal, preferences.pageSize))

  async function search() {
    loading.value = true
    error.value = null
    try {
      const result = await fetchResults()
      if (!result) return // a newer search took over
      response.value = result
      page.value = result.page
    } catch {
      error.value = 'The reports could not be loaded.'
    }
    loading.value = false
  }

  watch(
    () => preferences.pageSize,
    () => {
      page.value = 1
      if (response.value) void search()
    },
  )

  return {
    response,
    loading,
    error,
    items: computed(() => response.value?.items ?? []),
    total: computed(() => response.value?.total ?? 0),
    pageCount: computed(() => {
      const { total = 0, pageSize = 1 } = response.value ?? {}
      return Math.max(1, Math.ceil(total / pageSize))
    }),
    search,
  }
}
