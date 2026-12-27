<script setup lang="ts">
import { useReportSearchStore } from '@/stores/reportSearch'

/** `showText` is for pages without a search field, where the text would be invisible. */
defineProps<{ showText?: boolean }>()

const store = useReportSearchStore()
</script>

<template>
  <div
    v-if="store.activeFilters.length || (showText && store.q)"
    class="d-flex flex-wrap align-center ga-2"
  >
    <v-chip
      v-if="showText && store.q"
      close-label="Remove search text"
      closable
      size="small"
      color="primary"
      @click:close="store.setText('')"
    >
      “{{ store.q }}”
    </v-chip>
    <v-chip
      v-for="filter in store.activeFilters"
      :key="`${filter.key}:${filter.value}`"
      :close-label="`Remove filter ${filter.label}`"
      closable
      size="small"
      color="primary"
      @click:close="store.removeFilter(filter)"
    >
      {{ filter.label }}
    </v-chip>
    <v-btn variant="text" size="small" @click="showText ? store.clearAll() : store.clearFilters()">Clear all</v-btn>
  </div>
</template>
