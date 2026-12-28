<script setup lang="ts">
import { TYPE_ICONS, typeColor } from '@/api/categories'
import type { NewsReport } from '@/api/types'

/** "Weather · Flood · Warning", with the type in its own color. */
defineProps<{ report: NewsReport }>()
</script>

<template>
  <span>
    <span class="type" :style="{ color: `rgb(var(--v-theme-${typeColor(report.type)}))` }">
      <v-icon :icon="TYPE_ICONS[report.type]" size="16" class="mr-1" />{{ report.type }}</span>
    <template v-for="detail in report.details" :key="detail"> · {{ detail }}</template>
  </span>
</template>

<style scoped>
.type {
  font-weight: 600;
  white-space: nowrap;
}
</style>
