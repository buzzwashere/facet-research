<script setup lang="ts">
import { ref } from 'vue'
import { useReportSearchStore } from '@/stores/reportSearch'
import FilterTray from './FilterTray.vue'

const store = useReportSearchStore()
const open = ref(false)
</script>

<template>
  <v-btn
    color="primary"
    variant="flat"
    prepend-icon="mdi-tune-variant"
    :disabled="!store.facets.length"
    @click="open = true"
  >
    Filters{{ store.activeFilters.length ? ` (${store.activeFilters.length})` : '' }}
  </v-btn>
  <FilterTray v-model="open" />
</template>
