<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { CATEGORY_FACETS, TYPE_ICONS, typeColor } from '@/api/categories'
import FacetPanels from '@/components/FacetPanels.vue'
import FilterTrayButton from '@/components/FilterTrayButton.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Pick a report type first, then see the filters that only make sense for it. */
const store = useReportSearchStore()
const { mdAndUp } = useDisplay()

const category = computed(() => {
  const types = store.filters.type ?? []
  return types.length === 1 ? types[0] : undefined
})

const categories = computed(() => {
  const facet = store.facets.find((f) => f.key === 'type')
  return facet?.type === 'terms' ? facet.options : []
})

const detailsFor = (type: string) =>
  CATEGORY_FACETS.filter((f) => f.type === type).map((f) => f.label)

const facets = computed(() => store.facets.filter((f) => f.key !== 'type'))
// The category's own facets arrive with the first results for it.
const facetsReady = computed(() =>
  CATEGORY_FACETS.some(
    ({ key, type }) => type === category.value && facets.value.some((f) => f.key === key),
  ),
)

function open(type: string) {
  store.setFilter('type', [type])
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div v-if="!category" class="fit-scroll">
    <h1 class="text-headline-small mb-1">What kind of news?</h1>
    <p class="text-body-medium mb-4">Each category has its own filters.</p>

    <v-alert v-if="store.error" type="error" variant="tonal" :text="store.error">
      <template #append>
        <v-btn variant="text" @click="store.search()">Try again</v-btn>
      </template>
    </v-alert>
    <v-skeleton-loader v-else-if="!categories.length" type="article, article" />
    <template v-else>
      <div class="card-grid cards">
        <v-card
          v-for="option in categories"
          :key="option.value"
          class="h-100"
          border
          flat
          :disabled="option.count === 0"
          :title="option.label"
          :subtitle="`${option.count} ${option.count === 1 ? 'report' : 'reports'}`"
          @click="open(option.value)"
        >
          <template #prepend>
            <v-icon :icon="TYPE_ICONS[option.value]" :color="typeColor(option.value)" />
          </template>
          <v-card-text>Filter by {{ detailsFor(option.value).join(' and ').toLowerCase() }}</v-card-text>
        </v-card>
      </div>
      <v-btn
        class="mt-4"
        variant="text"
        color="primary"
        :to="{ name: 'sidebar', query: store.query }"
      >
        See all {{ store.total }} reports instead
      </v-btn>
    </template>
  </div>

  <div v-else class="fit">
    <div class="d-flex flex-wrap align-center ga-2 mb-4">
      <v-btn
        variant="text"
        color="primary"
        prepend-icon="mdi-arrow-left"
        @click="store.setFilter('type', [])"
      >
        All categories
      </v-btn>
      <v-icon :icon="TYPE_ICONS[category]" :color="typeColor(category)" />
      <h1 class="text-headline-small">{{ category }}</h1>
    </div>
    <div class="split">
      <aside v-if="mdAndUp" class="split-side" aria-label="Filters">
        <FacetPanels
          v-if="facetsReady"
          :key="category"
          :facets="facets"
          :filters="store.filters"
          :initially-open="4"
          @change="store.setFilter"
        />
        <v-skeleton-loader v-else type="article, article, article" />
      </aside>
      <ResultsPanel class="split-main">
        <template v-if="!mdAndUp" #actions><FilterTrayButton /></template>
      </ResultsPanel>
    </div>
  </div>
</template>

<style scoped>
.cards {
  --card-width: 260px;
}
</style>
