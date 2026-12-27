import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { listFields, queryReports, savedSearches } from '@/api/reports'
import {
  fingerprint,
  newGroup,
  rulesFromFilters,
  simplify,
  type FieldInfo,
  type RuleGroup,
  type SavedSearch,
} from '@/api/rules'
import { DEFAULT_SORT } from '@/api/searchParams'
import type { Filters, SortKey } from '@/api/types'
import { useResults } from './results'

/**
 * The query builder has its own store because nested and/or rules do not fit
 * the flat filters of the shared one. It uses the same API and results logic.
 */
export const useQueryBuilderStore = defineStore('queryBuilder', () => {
  const fields = ref<FieldInfo[]>([])
  const rules = ref<RuleGroup>(newGroup('all'))
  const sort = ref<SortKey>(DEFAULT_SORT)
  const page = ref(1)

  const saved = ref<SavedSearch[]>([])
  const currentId = ref<string | null>(null)
  const setupError = ref<string | null>(null)
  /** A short message, with a way back when something was replaced or deleted. */
  const notice = ref<{ text: string; undo?: () => void } | null>(null)

  const current = computed(() => saved.value.find((s) => s.id === currentId.value) ?? null)
  const meaning = computed(() => fingerprint(rules.value))
  const isEmpty = computed(() => simplify(rules.value) === null)
  const hasUnsavedChanges = computed(() =>
    current.value ? fingerprint(current.value.rules) !== meaning.value : !isEmpty.value,
  )

  const results = useResults(page, (signal, pageSize) =>
    queryReports(
      { rules: simplify(rules.value), sort: sort.value, page: page.value, pageSize },
      signal,
    ),
  )

  let timer: ReturnType<typeof setTimeout> | undefined
  // Unfinished conditions do not change the meaning, so they do not start a search.
  watch(meaning, () => {
    page.value = 1
  })
  watch([meaning, sort, page], () => {
    clearTimeout(timer)
    timer = setTimeout(() => void results.search(), 300)
  })

  /** Loads what the page needs. An untouched builder starts from the given filters. */
  async function start(filters: Filters) {
    setupError.value = null
    try {
      if (!fields.value.length) {
        const [allFields, allSaved] = await Promise.all([listFields(), savedSearches.list()])
        fields.value = allFields
        saved.value = allSaved
      }
    } catch {
      setupError.value = 'The query builder could not be loaded.'
      return
    }
    if (!rules.value.rules.length && !current.value) {
      rules.value = rulesFromFilters(filters, fields.value)
    }
    if (!results.response.value) void results.search()
  }

  /** Runs `change`, and offers to undo it if unsaved work was on screen. */
  function replaceQuery(text: string, change: () => void) {
    const before = { rules: rules.value, id: currentId.value }
    const losesWork = hasUnsavedChanges.value
    change()
    notice.value = losesWork
      ? {
          text,
          undo: () => {
            rules.value = before.rules
            currentId.value = before.id
          },
        }
      : null
  }

  function open(search: SavedSearch) {
    replaceQuery('Your unsaved query was replaced.', () => {
      rules.value = structuredClone(JSON.parse(JSON.stringify(search.rules)) as RuleGroup)
      currentId.value = search.id
    })
  }

  function clearAll() {
    replaceQuery('Your unsaved query was cleared.', () => {
      rules.value = newGroup('all')
      currentId.value = null
    })
  }

  /** Runs a saved search request and reports a failure. */
  async function attempt(action: () => Promise<void>, failure: string): Promise<boolean> {
    try {
      await action()
      return true
    } catch {
      notice.value = { text: failure }
      return false
    }
  }

  const saveAs = (name: string) =>
    attempt(async () => {
      const created = await savedSearches.create({ name, rules: simplify(rules.value) ?? rules.value })
      saved.value = [...saved.value, created]
      currentId.value = created.id
      notice.value = { text: `Saved “${name}”.` }
    }, 'The search could not be saved.')

  const saveChanges = () =>
    attempt(async () => {
      if (!current.value) return
      const updated = await savedSearches.update({
        ...current.value,
        rules: simplify(rules.value) ?? rules.value,
      })
      saved.value = saved.value.map((s) => (s.id === updated.id ? updated : s))
      notice.value = { text: `Saved “${updated.name}”.` }
    }, 'The changes could not be saved.')

  const remove = (search: SavedSearch) =>
    attempt(async () => {
      await savedSearches.remove(search.id)
      saved.value = saved.value.filter((s) => s.id !== search.id)
      const wasCurrent = currentId.value === search.id
      if (wasCurrent) currentId.value = null
      notice.value = {
        text: `Deleted “${search.name}”.`,
        undo: () =>
          void attempt(async () => {
            const { name, rules: oldRules } = search
            const restored = await savedSearches.create({ name, rules: oldRules })
            saved.value = [...saved.value, restored]
            if (wasCurrent && currentId.value === null) currentId.value = restored.id
          }, 'The search could not be restored.'),
      }
    }, 'The search could not be deleted.')

  function setSort(next: SortKey) {
    sort.value = next
    page.value = 1
  }

  function setPage(next: number) {
    page.value = next
  }

  return {
    fields,
    rules,
    sort,
    page,
    saved,
    current,
    setupError,
    notice,
    isEmpty,
    hasUnsavedChanges,
    ...results,
    start,
    open,
    clearAll,
    saveAs,
    saveChanges,
    remove,
    setSort,
    setPage,
  }
})
