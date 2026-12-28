<script setup lang="ts">
import { useReportSearchStore } from '@/stores/reportSearch'

const store = useReportSearchStore()

const layouts = [
  {
    name: 'sidebar',
    title: 'Sidebar',
    icon: 'mdi-page-layout-sidebar-left',
    summary: 'Filters stay visible on the left, and each choice updates the results right away.',
    fits: 'Large collections with many filter types, on desktop.',
    cost: 'Takes width from the results, and needs another layout on phones.',
  },
  {
    name: 'toolbar',
    title: 'Toolbar',
    icon: 'mdi-page-layout-header',
    summary: 'Filters open from dropdowns above full-width results, and apply right away.',
    fits: 'Visual results with only a few filter types.',
    cost: 'Filter values are hidden until a menu opens, and the bar gets crowded quickly.',
  },
  {
    name: 'tray',
    title: 'Filter tray',
    icon: 'mdi-page-layout-sidebar-right',
    summary: 'One button opens a panel. Choices apply together when you press "Show N reports".',
    fits: 'Phones, and people who already know several things they want.',
    cost: 'Filters are out of sight until opened, so exploring takes more steps.',
  },
  {
    name: 'search-box',
    title: 'Search box',
    icon: 'mdi-magnify',
    summary: 'Type "politics london" and the box offers those words as filters, with result counts.',
    fits: 'People who know what they want, and long lists such as people and keywords.',
    cost: 'People must guess what they can type, so it works best next to a filter list.',
  },
  {
    name: 'category',
    title: 'Category',
    icon: 'mdi-shape-outline',
    summary: 'Pick a type of news first. Then see filters made for it, such as Sport or Hazard.',
    fits: 'Collections where each kind of item has its own details.',
    cost: 'Adds a step, and does not suit searches that span several categories.',
  },
  {
    name: 'query-builder',
    title: 'Query builder',
    icon: 'mdi-filter-cog-outline',
    summary: 'Combine conditions with all, any, and none, then save the query to run it again.',
    fits: 'Researchers and staff who repeat precise searches.',
    cost: 'Takes learning, and is slow for a quick look.',
  },
  {
    name: 'guided',
    title: 'Guided questions',
    icon: 'mdi-comment-question-outline',
    summary: 'A few plain questions, one at a time. Each answer sets a filter.',
    fits: 'First-time or occasional visitors who do not know the filters.',
    cost: 'Slow for people who already know what they want.',
  },
]
</script>

<template>
  <div class="fit-scroll">
    <h1 class="text-headline-medium mb-2">Seven faceted search layouts</h1>
    <p class="text-body-large mb-6">
      Each prototype searches the same sample news reports. Your filters carry over when you
      switch tabs, so you can compare the same search in each layout. The query builder keeps its own
      query, and starts from your filters when it is empty.
    </p>
    <div class="card-grid cards">
      <v-card v-for="layout in layouts" :key="layout.name" class="h-100 d-flex flex-column" border flat>
        <v-card-item :title="layout.title">
          <template #prepend><v-icon :icon="layout.icon" color="primary" /></template>
        </v-card-item>
        <v-card-text class="flex-grow-1">
          <p class="mb-3">{{ layout.summary }}</p>
          <p class="mb-3"><strong>Fits:</strong> {{ layout.fits }}</p>
          <p><strong>Trade-off:</strong> {{ layout.cost }}</p>
        </v-card-text>
        <v-card-actions>
          <v-btn color="primary" variant="flat" :to="{ name: layout.name, query: store.query }">
            Open {{ layout.title.toLowerCase() }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </div>
  </div>
</template>

<style scoped>
.cards {
  --card-width: 280px;
}
</style>
