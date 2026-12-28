<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue'
import type { Suggestion, SuggestResponse } from '@/api/types'
import { useReportSearchStore, type ActiveFilter } from '@/stores/reportSearch'

/**
 * A search box that offers filters for the words being typed. Chosen filters
 * become chips inside the box, and the words they came from are removed.
 *
 * Follows the ARIA combobox pattern: focus stays in the input, nothing is
 * highlighted until the user presses an arrow key, and Enter without a
 * highlight searches for the text as typed.
 */
const store = useReportSearchStore()

const text = ref(store.q)
const open = ref(false)
const active = ref(-1)
const answer = shallowRef<SuggestResponse | null>(null)
const input = ref<HTMLInputElement | null>(null)
const listId = useId()
let timer: ReturnType<typeof setTimeout> | undefined

const ICONS: Record<string, string> = {
  type: 'mdi-shape-outline',
  location: 'mdi-map-marker-outline',
  near: 'mdi-map-marker-radius-outline',
  priority: 'mdi-flag-outline',
  published: 'mdi-calendar-outline',
  people: 'mdi-account-outline',
  keywords: 'mdi-tag-outline',
  source: 'mdi-newspaper-variant-outline',
}

interface Row {
  id: string
  icon: string
  label: string
  detail: string
  count: number
  choose: () => void
}

const rows = computed<Row[]>(() => {
  if (!answer.value) return []
  const { suggestions, text: answered, textCount } = answer.value
  const list = suggestions.map((s): Row => {
    const [first] = s.filters
    const several = s.filters.length > 1
    return {
      id: s.filters.map((f) => `${f.key}:${f.value}`).join('|'),
      icon: several ? 'mdi-filter-multiple-outline' : (ICONS[first?.key ?? ''] ?? 'mdi-filter-outline'),
      label: [
        ...s.filters.map((f) => f.label),
        ...(s.remainingText ? [`“${s.remainingText}”`] : []),
      ].join(' + '),
      detail: several ? s.filters.map((f) => f.facetLabel).join(' + ') : (first?.facetLabel ?? ''),
      count: s.count,
      choose: () => chooseFilters(s),
    }
  })
  if (answered) {
    list.push({
      id: 'text',
      icon: 'mdi-magnify',
      label: `Search for “${answered}”`,
      detail: 'Text',
      count: textCount,
      choose: searchText,
    })
  }
  return list
})

const expanded = computed(() => open.value && rows.value.length > 0)
const optionId = (index: number) => `${listId}-${index}`

// Follow outside changes, such as the Back button.
watch(
  () => store.q,
  (q) => {
    if (q !== text.value.trim()) text.value = q
  },
)

async function refresh() {
  try {
    const result = await store.suggest(text.value.trim())
    if (!result) return
    answer.value = result
  } catch {
    answer.value = null // the box still works as a plain text search
  }
  active.value = -1
}

function show() {
  clearTimeout(timer)
  open.value = true
  void refresh()
}

function close() {
  clearTimeout(timer)
  open.value = false
  active.value = -1
}

function onInput() {
  open.value = true
  active.value = -1
  clearTimeout(timer)
  timer = setTimeout(refresh, 120)
}

function chooseFilters(suggestion: Suggestion) {
  store.applySuggestion(suggestion)
  text.value = suggestion.remainingText
  answer.value = null
  close()
  input.value?.focus()
}

function removeFilter(filter: ActiveFilter) {
  store.removeFilter(filter)
  input.value?.focus()
}

function searchText() {
  store.setText(text.value)
  close()
}

function choose(row: Row) {
  // Ignore a list that is about to be replaced, or newer typing would be lost.
  if (answer.value?.text === text.value.trim()) row.choose()
}

function clearAll() {
  text.value = ''
  answer.value = null
  store.clearAll()
  close()
  input.value?.focus()
}

function move(step: 1 | -1) {
  if (!expanded.value) return show()
  // -1 is the input itself, so arrowing past either end returns to it.
  const size = rows.value.length + 1
  active.value = ((active.value + 1 + step + size) % size) - 1
  void nextTick(() =>
    document.getElementById(optionId(active.value))?.scrollIntoView({ block: 'nearest' }),
  )
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      return move(1)
    case 'ArrowUp':
      event.preventDefault()
      return move(-1)
    case 'Enter': {
      event.preventDefault()
      const row = expanded.value ? rows.value[active.value] : undefined
      return row ? choose(row) : searchText()
    }
    case 'Escape':
      if (expanded.value) close()
      else text.value = ''
      return
    case 'Backspace': {
      const last = store.activeFilters.at(-1)
      if (text.value === '' && last && !event.repeat) {
        store.removeFilter(last)
        if (open.value) show()
      }
    }
  }
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="suggest" @focusout="close">
    <div class="box" @click.self="input?.focus()">
      <v-icon icon="mdi-magnify" class="mr-1" />
      <v-chip
        v-for="filter in store.activeFilters"
        :key="`${filter.key}:${filter.value}`"
        :close-label="`Remove filter ${filter.label}`"
        closable
        size="small"
        color="primary"
        @click:close="removeFilter(filter)"
      >
        {{ filter.label }}
      </v-chip>
      <input
        ref="input"
        v-model="text"
        type="text"
        role="combobox"
        aria-label="Search news reports"
        aria-autocomplete="list"
        autocomplete="off"
        spellcheck="false"
        :aria-expanded="expanded"
        :aria-controls="listId"
        :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
        :placeholder="store.activeFilters.length ? 'Add another filter' : 'Try “politics london”'"
        @input="onInput"
        @click="show"
        @keydown="onKeydown"
      />
      <v-btn
        v-if="text || store.activeFilters.length"
        icon="mdi-close"
        size="small"
        variant="text"
        density="comfortable"
        aria-label="Clear search and filters"
        @click="clearAll"
      />
    </div>

    <v-card v-show="expanded" class="popup" elevation="6" @mousedown.prevent>
      <p v-if="answer?.text === ''" class="text-label-medium px-4 pt-3">Suggested filters</p>
      <ul :id="listId" role="listbox" aria-label="Suggestions">
        <li
          v-for="(row, index) in rows"
          :id="optionId(index)"
          :key="row.id"
          role="option"
          :aria-selected="index === active"
          :class="{ active: index === active }"
          @click="choose(row)"
        >
          <v-icon :icon="row.icon" size="20" color="secondary" />
          <span class="label">{{ row.label }}</span>
          <span class="detail"><span class="d-sr-only">, </span>{{ row.detail }}</span>
          <span class="count"><span class="d-sr-only">, </span>{{ row.count }}<span class="d-sr-only">{{ row.count === 1 ? ' report' : ' reports' }}</span></span>
        </li>
      </ul>
    </v-card>
    <p class="d-sr-only" role="status">
      {{ expanded ? `${rows.length} suggestions` : '' }}
    </p>
  </div>
</template>

<style scoped>
.suggest {
  position: relative;
}
.box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 52px;
  padding: 8px 12px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.55);
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
  cursor: text;
}
.box:focus-within {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
}
input {
  flex: 1 1 160px;
  min-width: 0;
  height: 32px;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
}
input::placeholder {
  color: rgba(var(--v-theme-on-surface), 0.7);
  opacity: 1;
}
.popup {
  position: absolute;
  inset: calc(100% + 4px) 0 auto 0;
  max-width: 640px; /* keeps each count close to its label */
  z-index: 10;
  max-height: min(440px, 60vh);
  overflow-y: auto;
}
ul {
  margin: 0;
  padding: 8px 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 6px 16px;
  cursor: pointer;
}
li:hover {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
li.active {
  background: rgba(var(--v-theme-primary), 0.14);
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}
.label {
  flex: 1;
  min-width: 0;
}
.detail,
.count {
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 0.8125rem;
}
.count {
  min-width: 3ch;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
