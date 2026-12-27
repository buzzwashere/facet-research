<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import { SORT_OPTIONS } from '@/api/searchParams'
import { PAGE_SIZES, usePreferencesStore } from '@/stores/preferences'
import { useReportSearchStore } from '@/stores/reportSearch'
import type { ResultsSource } from '@/stores/results'
import ActiveFilters from './ActiveFilters.vue'
import ReportCard from './ReportCard.vue'
import ReportRow from './ReportRow.vue'

/** Result count, sort, applied filters, cards or list, and paging. The same in every layout. */
const props = defineProps<{
  hideActiveFilters?: boolean
  /** Also show the search text as a chip, on pages without a search field. */
  showText?: boolean
  /** Where the results come from. The shared search store unless given. */
  source?: ResultsSource
}>()

const store: ResultsSource = props.source ?? useReportSearchStore()
const preferences = usePreferencesStore()
const { xs } = useDisplay()

/** "21-40 of 247 reports" */
const summary = computed(() => {
  if (!store.response) return store.loading ? 'Loading reports' : ''
  const { total, page, pageSize, items } = store.response
  const noun = total === 1 ? 'report' : 'reports'
  if (total <= 1) return `${total} ${noun}`
  const first = (page - 1) * pageSize + 1
  const last = first + items.length - 1
  return `${first === last ? first : `${first}-${last}`} of ${total} ${noun}`
})

// New results start at the top of their own scroll area, where there is one.
const scroller = ref<HTMLElement | null>(null)
watch(
  () => store.response,
  () => scroller.value?.scrollTo({ top: 0 }),
)

function goToPage(page: number) {
  store.setPage(page)
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <section class="fit" aria-label="Results">
    <div class="d-flex flex-wrap align-center ga-3 mb-3">
      <slot name="actions" />
      <p class="text-title-medium" role="status">{{ summary }}</p>
      <v-spacer />
      <v-select
        class="sort"
        label="Sort by"
        :items="SORT_OPTIONS"
        :model-value="store.sort"
        @update:model-value="store.setSort($event)"
      />
      <v-btn-toggle
        v-model="preferences.resultsView"
        aria-label="Results view"
        mandatory
        density="compact"
        variant="outlined"
        color="primary"
        divided
      >
        <v-btn value="cards" width="44" icon="mdi-view-grid-outline" aria-label="Card view" title="Card view" />
        <v-btn value="list" width="44" icon="mdi-view-list-outline" aria-label="List view" title="List view" />
      </v-btn-toggle>
    </div>

    <ActiveFilters v-if="!hideActiveFilters" :show-text="showText" class="mb-3" />

    <div class="progress">
      <v-progress-linear v-if="store.loading" indeterminate color="primary" height="3" />
    </div>

    <div ref="scroller" class="fit-scroll" tabindex="0">
      <v-alert v-if="store.error" type="error" variant="tonal" :text="store.error">
        <template #append>
          <v-btn variant="text" @click="store.search()">Try again</v-btn>
        </template>
      </v-alert>

      <v-skeleton-loader
        v-else-if="!store.response && preferences.resultsView === 'list'"
        type="list-item-three-line@6"
      />
      <div v-else-if="!store.response" class="card-grid">
        <v-skeleton-loader v-for="n in 6" :key="n" type="article, actions" />
      </div>

      <v-empty-state
        v-else-if="!store.items.length"
        icon="mdi-newspaper-variant-outline"
        title="No reports match"
        text="Remove a filter or change your search words."
      >
        <template #actions>
          <v-btn color="primary" variant="flat" @click="store.clearAll()">Clear search and filters</v-btn>
        </template>
      </v-empty-state>

      <template v-else>
        <v-card v-if="preferences.resultsView === 'list'" border flat :class="{ stale: store.loading }">
          <ul class="list">
            <ReportRow v-for="report in store.items" :key="report.id" :report="report" />
          </ul>
        </v-card>
        <div v-else class="card-grid" :class="{ stale: store.loading }">
          <ReportCard v-for="report in store.items" :key="report.id" :report="report" />
        </div>
      </template>
    </div>

    <!-- Stays when everything fits on one page, so a smaller size can be chosen again. -->
    <div
      v-if="!store.error && store.total > PAGE_SIZES[0]"
      class="d-flex flex-wrap align-center justify-center ga-3 mt-3"
    >
      <v-pagination
        v-if="store.pageCount > 1"
        :length="store.pageCount"
        :model-value="store.page"
        :density="xs ? 'comfortable' : 'default'"
        :total-visible="xs ? 3 : 5"
        @update:model-value="goToPage"
      />
      <v-select
        v-model="preferences.pageSize"
        class="page-size"
        label="Items per page"
        :items="PAGE_SIZES"
      />
    </div>
  </section>
</template>

<style scoped>
.sort {
  flex: 0 0 210px;
}
.page-size {
  flex: 0 0 150px;
}
.progress {
  height: 3px;
  margin-bottom: 12px;
}
.list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.stale {
  opacity: 0.55;
}
</style>
