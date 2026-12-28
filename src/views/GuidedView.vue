<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CATEGORY_FACETS, pruneFilters, TYPE_ICONS, typeColor } from '@/api/categories'
import { parseDateRange } from '@/api/dates'
import { toQuery } from '@/api/searchParams'
import type { FacetOption, Filters } from '@/api/types'
import ActiveFilters from '@/components/ActiveFilters.vue'
import CustomDates from '@/components/CustomDates.vue'
import FilterTrayButton from '@/components/FilterTrayButton.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import { focusIfLost } from '@/composables/focus'
import { useReportSearchStore } from '@/stores/reportSearch'

/**
 * Plain questions, one at a time. Each answer sets a filter right away, so the
 * counts on the next question already reflect it.
 */
const store = useReportSearchStore()
const route = useRoute()
const router = useRouter()

const RESULTS = 'results'
const MAX_PLACES = 7

const DETAIL_QUESTIONS: Record<string, string> = {
  policyArea: 'Which area of politics?',
  sport: 'Which sport?',
  artForm: 'Which kind of art?',
  industry: 'Which industry?',
  field: 'Which field of science?',
  healthTopic: 'Which health topic?',
  hazard: 'What kind of weather?',
}

interface Answer {
  label: string
  values: string[]
  count: number
  icon?: string
  color?: string
}
interface Question {
  key: string
  title: string
  skip: string
}

function questionsFor(filters: Filters): Question[] {
  const types = filters.type ?? []
  // One follow-up question, about whatever type was chosen.
  const detail = CATEGORY_FACETS.find((f) => types.length === 1 && f.type === types[0])
  return [
    { key: 'type', title: 'What kind of news are you looking for?', skip: 'Any kind' },
    ...(detail
      ? [{ key: detail.key, title: DETAIL_QUESTIONS[detail.key] ?? detail.label, skip: 'Any' }]
      : []),
    { key: 'location', title: 'Where did it happen?', skip: 'Anywhere' },
    { key: 'published', title: 'How recent should it be?', skip: 'Any time' },
    { key: 'priority', title: 'How important should it be?', skip: 'Any importance' },
  ]
}

const heading = ref<HTMLElement | null>(null)
const questions = computed(() => questionsFor(store.filters))
/** The first question when the path names one that does not apply. */
const step = computed(() =>
  Math.max(
    0,
    questions.value.findIndex((q) => q.key === route.params.step),
  ),
)
const question = computed(() =>
  route.params.step === RESULTS ? undefined : questions.value[step.value],
)

const options = computed<FacetOption[]>(() => {
  const facet = store.facets.find((f) => f.key === question.value?.key)
  return facet && facet.type !== 'near' ? facet.options : []
})

/** There are many places, so those without results are left out. */
const places = computed(() =>
  options.value.filter((o) => o.count > 0 || store.filters.location?.includes(o.value)),
)

const answers = computed<Answer[]>(() => {
  const key = question.value?.key
  if (key === 'priority') {
    const count = (value: string) => options.value.find((o) => o.value === value)?.count ?? 0
    return [
      { label: 'Only the most important', values: ['high'], count: count('high') },
      {
        label: 'Important and medium',
        values: ['high', 'medium'],
        count: count('high') + count('medium'),
      },
    ]
  }
  const shown = key === 'location' ? places.value.slice(0, MAX_PLACES) : options.value
  return shown.map(({ value, label, count }) => ({
    label,
    values: [value],
    count,
    icon: key === 'type' ? TYPE_ICONS[value] : undefined,
    color: key === 'type' ? typeColor(value) : undefined,
  }))
})

const otherPlaces = computed(() =>
  question.value?.key === 'location'
    ? places.value.slice(MAX_PLACES).map((o) => ({
        title: `${o.label} (${o.count})`,
        value: o.value,
      }))
    : [],
)
const otherPlace = computed(() => {
  const chosen = store.filters.location ?? []
  return chosen.length === 1 && otherPlaces.value.some((p) => p.value === chosen[0])
    ? chosen[0]
    : null
})

function isChosen(values: string[]) {
  const current = store.filters[question.value?.key ?? ''] ?? []
  return current.length === values.length && values.every((v) => current.includes(v))
}

/** The date question also takes a start and end date. */
const asksForDates = computed(() => question.value?.key === 'published')
const savedDates = computed(() => {
  const value = store.filters.published?.[0]
  return value && parseDateRange(value) ? value : ''
})
const choosingDates = ref(false)
watch(question, () => {
  choosingDates.value = false
})

/** Like the other answers, choosing the saved dates again moves on. */
function answerWithDates() {
  if (savedDates.value) answer([savedDates.value])
  else choosingDates.value = true
}
const datesButton = useTemplateRef('datesButton')
function cancelDates() {
  choosingDates.value = false
  void focusIfLost(() => datesButton.value)
}

/**
 * Changes the page address, and the store follows it. The question and its
 * answer then share one history entry.
 */
function goTo(next: string | undefined, filters = store.filters, q = store.q) {
  const query = toQuery({ q, filters, sort: store.sort, page: 1 })
  void router.push({ name: 'guided', params: { step: next === 'type' ? null : next }, query })
}

function answer(values: string[]) {
  if (!question.value) return
  const { key } = question.value
  const filters = pruneFilters({ ...store.filters, [key]: values })
  const next = questionsFor(filters)
  goTo(next[next.findIndex((q) => q.key === key) + 1]?.key ?? RESULTS, filters)
}

const goBack = () => goTo(questions.value[step.value - 1]?.key)
const startOver = () => goTo('type', {}, '')

// Keyboard and screen reader users start at the new question.
watch(
  () => route.params.step,
  () => void nextTick(() => heading.value?.focus()),
)
</script>

<template>
  <div v-if="question" class="question fit-scroll">
    <p class="text-label-large">Question {{ step + 1 }} of {{ questions.length }}</p>
    <v-progress-linear
      class="mt-2 mb-6"
      color="primary"
      rounded
      aria-hidden="true"
      :model-value="((step + 1) / questions.length) * 100"
    />
    <h1 ref="heading" class="text-headline-small mb-4" tabindex="-1">{{ question.title }}</h1>

    <v-alert v-if="store.error" type="error" variant="tonal" :text="store.error">
      <template #append>
        <v-btn variant="text" @click="store.search()">Try again</v-btn>
      </template>
    </v-alert>
    <v-skeleton-loader v-else-if="!options.length" type="list-item@4" />
    <div v-else class="answers">
      <button
        v-for="item in answers"
        :key="item.label"
        type="button"
        class="answer"
        :class="{ chosen: isChosen(item.values) }"
        :aria-pressed="isChosen(item.values)"
        :disabled="item.count === 0"
        @click="answer(item.values)"
      >
        <v-icon v-if="item.icon" :icon="item.icon" :color="item.color" />
        <span class="label">{{ item.label }}</span>
        <span class="count"><span class="d-sr-only">, </span>{{ item.count }}<span class="d-sr-only">{{ item.count === 1 ? ' report' : ' reports' }}</span></span>
        <v-icon v-if="isChosen(item.values)" icon="mdi-check" color="primary" />
      </button>
      <button
        v-if="asksForDates"
        ref="datesButton"
        type="button"
        class="answer"
        :class="{ chosen: savedDates || choosingDates }"
        :aria-pressed="Boolean(savedDates) || choosingDates"
        @click="answerWithDates"
      >
        <span class="label">Custom dates</span>
        <v-icon v-if="savedDates || choosingDates" icon="mdi-check" color="primary" />
      </button>
      <button type="button" class="answer" @click="answer([])">
        <span class="label">{{ question.skip }}</span>
      </button>
    </div>
    <CustomDates
      v-if="asksForDates && (savedDates || choosingDates)"
      class="dates"
      :model-value="savedDates"
      @save="answer([$event])"
      @cancel="cancelDates"
    />
    <v-autocomplete
      v-if="otherPlaces.length"
      class="mt-3"
      label="Somewhere else"
      variant="outlined"
      hide-details
      :items="otherPlaces"
      :model-value="otherPlace"
      @update:model-value="$event && answer([$event])"
    />

    <ActiveFilters show-text class="mt-6" />
    <div class="d-flex flex-wrap ga-2 mt-6">
      <v-btn v-if="step > 0" variant="text" prepend-icon="mdi-arrow-left" @click="goBack">
        Back
      </v-btn>
      <v-spacer />
      <v-btn color="primary" variant="tonal" :loading="store.loading" @click="goTo(RESULTS)">
        Show {{ store.total }} {{ store.total === 1 ? 'report' : 'reports' }}
      </v-btn>
    </div>
  </div>

  <div v-else class="fit">
    <h1 ref="heading" class="text-headline-small mb-4" tabindex="-1">Reports for you</h1>
    <ResultsPanel show-text>
      <template #actions>
        <v-btn color="primary" variant="flat" @click="goTo('type')">Change answers</v-btn>
        <FilterTrayButton />
        <v-btn variant="text" @click="startOver">Start over</v-btn>
      </template>
    </ResultsPanel>
  </div>
</template>

<style scoped>
.question {
  margin-top: 16px;
}
h1:focus {
  outline: none;
}
.answers {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 8px;
}
.answer {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 8px 16px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.5);
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.answer:hover:enabled {
  border-color: rgb(var(--v-theme-primary));
}
.answer:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.answer.chosen {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}
.answer:disabled {
  opacity: 0.5;
  cursor: default;
}
.dates {
  max-width: 300px;
}
.label {
  flex: 1;
}
.count {
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-variant-numeric: tabular-nums;
}
</style>
