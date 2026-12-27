<script setup lang="ts">
import type { NewsReport } from '@/api/types'
import { originLine, PRIORITY, topicLine } from './reportText'

defineProps<{ report: NewsReport }>()
</script>

<template>
  <v-card class="h-100 d-flex flex-column pa-4" border flat>
    <div class="d-flex align-center justify-space-between mb-2">
      <span class="text-label-large">{{ topicLine(report) }}</span>
      <v-chip size="small" :color="PRIORITY[report.priority].color">
        {{ PRIORITY[report.priority].label }}
      </v-chip>
    </div>
    <h3 class="text-title-medium">{{ report.title }}</h3>
    <p class="text-body-small mt-1">{{ originLine(report) }}</p>
    <p class="text-body-medium my-3">{{ report.abstract }}</p>
    <div class="mt-auto text-body-small">
      <p><strong>People:</strong> {{ report.people.join(', ') }}</p>
      <p><strong>Keywords:</strong> {{ report.keywords.join(', ') }}</p>
    </div>
  </v-card>
</template>
