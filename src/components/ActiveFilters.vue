<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { focusIfLost } from '@/composables/focus'
import { useReportSearchStore, type ActiveFilter } from '@/stores/reportSearch'

/** `showText` is for pages without a search field, where the text would be invisible. */
const props = defineProps<{ showText?: boolean }>()

const store = useReportSearchStore()
const bar = useTemplateRef('bar')

function remove(filter: ActiveFilter, index: number) {
  store.removeFilter(filter)
  // On to the next filter, or the last one that is left.
  void focusIfLost(() => {
    const buttons = bar.value?.querySelectorAll<HTMLElement>('.filter .v-chip__close')
    return buttons?.[Math.min(index, buttons.length - 1)]
  })
}

function removeText() {
  store.setText('')
  void focusIfLost()
}

function clear() {
  if (props.showText) store.clearAll()
  else store.clearFilters()
  void focusIfLost()
}
</script>

<template>
  <div
    v-if="store.activeFilters.length || (showText && store.q)"
    ref="bar"
    class="d-flex flex-wrap align-center ga-2"
    role="group"
    aria-label="Active filters"
  >
    <v-chip
      v-if="showText && store.q"
      close-label="Remove search text"
      closable
      size="small"
      color="primary"
      @click:close="removeText"
    >
      “{{ store.q }}”
    </v-chip>
    <v-chip
      v-for="(filter, index) in store.activeFilters"
      :key="`${filter.key}:${filter.value}`"
      class="filter"
      :close-label="`Remove filter ${filter.label}`"
      closable
      size="small"
      color="primary"
      @click:close="remove(filter, index)"
    >
      {{ filter.label }}
    </v-chip>
    <v-btn variant="text" size="small" @click="clear">Clear all</v-btn>
  </div>
</template>
