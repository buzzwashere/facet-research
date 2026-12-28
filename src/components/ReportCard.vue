<script setup lang="ts">
import type { NewsReport } from '@/api/types'
import { typeColor } from '@/api/categories'
import { originLine, PRIORITY } from './reportText'
import TopicLine from './TopicLine.vue'

defineProps<{ report: NewsReport }>()
</script>

<template>
  <v-card
    tag="li"
    class="report-card h-100 d-flex flex-column pa-4"
    border
    flat
    :style="{ '--accent': `var(--v-theme-${typeColor(report.type)})` }"
  >
    <div class="d-flex align-center justify-space-between mb-2">
      <TopicLine class="text-label-large" :report="report" />
      <v-chip size="small" :color="PRIORITY[report.priority].color">
        {{ PRIORITY[report.priority].label }}
        <span v-if="report.priority !== 'high'" class="d-sr-only">&nbsp;priority</span>
      </v-chip>
    </div>
    <h3 class="report-title text-title-medium" tabindex="0">{{ report.title }}</h3>
    <p class="text-body-small mt-1">{{ originLine(report) }}</p>
    <p class="text-body-medium my-3">{{ report.abstract }}</p>
    <div class="mt-auto text-body-small">
      <p><strong>People:</strong> {{ report.people.join(', ') }}</p>
      <p><strong>Keywords:</strong> {{ report.keywords.join(', ') }}</p>
    </div>
  </v-card>
</template>

<style scoped>
.report-title {
  scroll-margin-block: 56px 190px;
}
.report-card {
  border-top: 3px solid rgba(var(--accent), 0.7);
}
</style>
