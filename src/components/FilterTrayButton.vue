<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { useReportSearchStore } from '@/stores/reportSearch'
import FilterTray from './FilterTray.vue'

const store = useReportSearchStore()
const open = ref(false)

// Closing the tray returns keyboard users to where they opened it.
const button = useTemplateRef<{ $el: HTMLElement }>('button')
watch(open, async (isOpen) => {
  if (isOpen) return
  await nextTick()
  button.value?.$el.focus()
})
</script>

<template>
  <v-btn
    ref="button"
    aria-haspopup="dialog"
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
