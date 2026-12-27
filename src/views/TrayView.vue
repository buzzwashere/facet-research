<script setup lang="ts">
import FilterTrayButton from '@/components/FilterTrayButton.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'

/** Facets are hidden behind one button at every screen size and apply as a batch. */
</script>

<template>
  <ResultsPanel>
    <template #actions><FilterTrayButton /></template>
  </ResultsPanel>
</template>
