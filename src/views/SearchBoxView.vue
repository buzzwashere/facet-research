<script setup lang="ts">
import FilterTrayButton from '@/components/FilterTrayButton.vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import SuggestBox from '@/components/SuggestBox.vue'

/**
 * Filters are typed. The tray stays available for people who want to browse
 * what they could filter by.
 */
</script>

<template>
  <div class="fit">
    <SuggestBox class="mb-4" />
    <ResultsPanel hide-active-filters>
      <template #actions><FilterTrayButton /></template>
    </ResultsPanel>
  </div>
</template>
