<script setup lang="ts">
import type { NewsReport } from '@/api/types'
import { originLine, PRIORITY } from './reportText'
import TopicLine from './TopicLine.vue'

/** A compact report for scanning. The card shows people and keywords as well. */
defineProps<{ report: NewsReport }>()
</script>

<template>
  <li class="report-row">
    <div class="text">
      <h3 class="report-title text-title-medium" tabindex="0">{{ report.title }}</h3>
      <p class="text-body-small"><TopicLine :report="report" /> · {{ originLine(report) }}</p>
      <p class="abstract text-body-medium">{{ report.abstract }}</p>
    </div>
    <v-chip size="small" :color="PRIORITY[report.priority].color">
      {{ PRIORITY[report.priority].label }}
      <span v-if="report.priority !== 'high'" class="d-sr-only">&nbsp;priority</span>
    </v-chip>
  </li>
</template>

<style scoped>
.report-title {
  scroll-margin-block: 14px 64px;
}
.report-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 12px 16px;
}
.report-row + .report-row {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.text {
  flex: 1;
  min-width: 0;
}
h3,
p {
  margin: 0;
}
p {
  margin-top: 4px;
}
.abstract {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
