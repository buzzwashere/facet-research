import { ref, watch, type Ref } from 'vue'
import { defineStore } from 'pinia'

export type ThemeName = 'light' | 'dark'
export type ResultsView = 'cards' | 'list'

export const PAGE_SIZES = [10, 20, 50, 100] as const
export type PageSize = (typeof PAGE_SIZES)[number]

/** A setting kept in this browser. Falls back when storage is empty or blocked. */
function remembered<T extends string | number>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): Ref<T> {
  const storageKey = `facet-research.${key}`
  let stored: string | null = null
  try {
    stored = localStorage.getItem(storageKey)
  } catch {
    // Storage is blocked, so the setting lasts until the page closes.
  }
  const value = ref(allowed.find((option) => String(option) === stored) ?? fallback) as Ref<T>
  watch(value, (next) => {
    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      // As above.
    }
  })
  return value
}

/** How the app looks. Shared by every layout. */
export const usePreferencesStore = defineStore('preferences', () => {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  const theme = remembered<ThemeName>('theme', ['light', 'dark'], systemTheme)
  const resultsView = remembered<ResultsView>('results-view', ['cards', 'list'], 'cards')
  const pageSize = remembered<PageSize>('page-size', PAGE_SIZES, 20)

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  return { theme, resultsView, pageSize, toggleTheme }
})
