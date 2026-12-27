import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fromQuery, queryKey, toQuery } from '@/api/searchParams'
import { useReportSearchStore } from '@/stores/reportSearch'

/**
 * Keeps the store and the page URL in step, and runs the search when either
 * changes. Searches can then be bookmarked, and Back undoes a filter.
 * Call once, from the root component.
 */
export function useSearchUrlSync() {
  const route = useRoute()
  const router = useRouter()
  const store = useReportSearchStore()

  const routeKey = () => queryKey(toQuery(fromQuery(route.query)))

  // Store to URL, plus the search itself
  watch(
    () => store.key,
    () => {
      if (!route.meta.search) return
      if (routeKey() !== store.key) void router.push({ query: store.query })
      void store.search()
    },
  )

  // URL to store
  watch(
    () => route.fullPath,
    () => {
      if (!route.meta.search) return
      if (routeKey() !== store.key) store.loadFromQuery(route.query)
      else if (!store.response && !store.loading) void store.search()
    },
    { immediate: true },
  )
}
