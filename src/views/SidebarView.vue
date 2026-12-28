<script setup lang="ts">
import { useDisplay } from 'vuetify'
import FacetPanels from '@/components/FacetPanels.vue'
import FilterTrayButton from '@/components/FilterTrayButton.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import SkipLink from '@/components/SkipLink.vue'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Facets stay visible on the left and apply immediately. Small screens get the tray. */
const store = useReportSearchStore()
const { mdAndUp } = useDisplay()
</script>

<template>
  <div class="split">
    <aside v-if="mdAndUp" class="split-side" aria-label="Filters">
      <SkipLink target="results">Skip filters</SkipLink>
      <FacetPanels
        v-if="store.facets.length"
        :facets="store.facets"
        :filters="store.filters"
        :initially-open="5"
        @change="store.setFilter"
      />
      <v-skeleton-loader v-else type="article, article, article" />
    </aside>
    <ResultsPanel class="split-main">
      <template v-if="!mdAndUp" #actions><FilterTrayButton /></template>
    </ResultsPanel>
  </div>
</template>
