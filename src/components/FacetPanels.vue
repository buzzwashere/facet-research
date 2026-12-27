<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Facet, Filters } from '@/api/types'
import FacetControl from './FacetControl.vue'

/** A vertical stack of collapsible facets, for the sidebar and the tray. */
const props = defineProps<{ facets: Facet[]; filters: Filters; initiallyOpen: number }>()
defineEmits<{ change: [key: string, values: string[]] }>()

const open = ref(
  props.facets
    .filter((f, i) => i < props.initiallyOpen || props.filters[f.key]?.length)
    .map((f) => f.key),
)

// Facets that appear later, because a report type was chosen, start open.
watch(
  () => props.facets.map((f) => f.key),
  (keys, before) => {
    open.value = [...open.value, ...keys.filter((key) => !before.includes(key))]
  },
)
</script>

<template>
  <v-expansion-panels v-model="open" multiple flat variant="accordion">
    <v-expansion-panel v-for="facet in facets" :key="facet.key" :value="facet.key">
      <v-expansion-panel-title>
        <span class="text-title-small">
          {{ facet.label }}{{ filters[facet.key]?.length ? ` (${filters[facet.key]?.length})` : '' }}
        </span>
      </v-expansion-panel-title>
      <v-expansion-panel-text>
        <FacetControl
          :facet="facet"
          :model-value="filters[facet.key] ?? []"
          @update:model-value="$emit('change', facet.key, $event)"
        />
      </v-expansion-panel-text>
    </v-expansion-panel>
  </v-expansion-panels>
</template>
