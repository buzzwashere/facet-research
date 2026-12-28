<script setup lang="ts">
import { computed, ref } from 'vue'
import { CATEGORY_FACETS } from '@/api/categories'
import FacetControl from '@/components/FacetControl.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import { focusInside } from '@/composables/focus'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Facets sit in dropdowns above full-width results and apply immediately. */
const PRIMARY = ['type', 'location', 'priority', 'published', 'people']

const store = useReportSearchStore()
const showAll = ref(false)

const isPrimary = (key: string) =>
  PRIMARY.includes(key) || CATEGORY_FACETS.some((f) => f.key === key)
const visibleFacets = computed(() =>
  store.facets.filter((f) => showAll.value || isPrimary(f.key)),
)
const hiddenCount = computed(
  () => store.activeFilters.filter((f) => !isPrimary(f.key)).length,
)
const selectedCount = (key: string) => store.filters[key]?.length ?? 0
</script>

<template>
  <div class="fit">
    <div class="bar" role="group" aria-label="Filters">
      <v-menu
        v-for="facet in visibleFacets"
        :key="facet.key"
        :close-on-content-click="false"
        location="bottom start"
        @update:model-value="$event && focusInside(`filter-${facet.key}`)"
      >
        <template #activator="{ props: activator }">
          <v-btn
            v-bind="activator"
            aria-haspopup="dialog"
            append-icon="mdi-menu-down"
            :color="selectedCount(facet.key) ? 'primary' : undefined"
            :variant="selectedCount(facet.key) ? 'tonal' : 'outlined'"
          >
            {{ facet.label }}{{ selectedCount(facet.key) ? ` (${selectedCount(facet.key)})` : '' }}
          </v-btn>
        </template>
        <v-card
          :id="`filter-${facet.key}`"
          width="300"
          class="pa-3"
          role="dialog"
          :aria-label="`${facet.label} filter`"
        >
          <FacetControl
            :facet="facet"
            :model-value="store.filters[facet.key] ?? []"
            @update:model-value="store.setFilter(facet.key, $event)"
          />
        </v-card>
      </v-menu>
      <v-btn
        v-if="store.facets.length"
        variant="text"
        color="primary"
        :aria-expanded="showAll"
        @click="showAll = !showAll"
      >
        {{ showAll ? 'Fewer filters' : `More filters${hiddenCount ? ` (${hiddenCount})` : ''}` }}
      </v-btn>
    </div>
    <ResultsPanel />
  </div>
</template>

<style scoped>
.bar {
  position: sticky;
  top: var(--v-layout-top, 0);
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 52px;
  margin-bottom: 12px;
  padding-block: 8px;
  background: rgb(var(--v-theme-background));
}
/* One swipeable row on phones instead of a tall stack of buttons. */
@media (max-width: 600px) {
  .bar {
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .bar > .v-btn {
    flex: none;
  }
}
</style>
