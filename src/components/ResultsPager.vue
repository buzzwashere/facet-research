<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { PAGE_SIZES, usePreferencesStore } from '@/stores/preferences'
import type { ResultsSource } from '@/stores/results'

/** Page numbers and items per page. `compact` fits them in the results header. */
const props = defineProps<{ store: ResultsSource; compact?: boolean }>()

const preferences = usePreferencesStore()
const { xs } = useDisplay()

function goToPage(page: number) {
  props.store.setPage(page)
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <!-- Stays when everything fits on one page, so a smaller size can be chosen again. -->
  <div
    v-if="!store.error && store.total > PAGE_SIZES[0]"
    class="d-flex align-center justify-center ga-3"
    :class="{ compact, 'flex-wrap': !compact }"
  >
    <v-pagination
      v-if="store.pageCount > 1"
      :length="store.pageCount"
      :model-value="store.page"
      :density="compact ? 'compact' : xs ? 'comfortable' : 'default'"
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
</template>

<style scoped>
.page-size {
  flex: 0 0 150px;
}
.compact .page-size {
  flex-basis: 120px;
}
.compact :deep(.v-pagination__list > li) {
  margin: 0 1px;
}
</style>
