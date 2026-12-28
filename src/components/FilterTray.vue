<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { pruneFilters } from '@/api/categories'
import type { Filters, SearchResponse } from '@/api/types'
import { useReportSearchStore } from '@/stores/reportSearch'
import FacetPanels from './FacetPanels.vue'

/**
 * Overlay with batch filtering. Choices go into a draft, and the results only
 * change when the user presses "Show N reports". Closing discards the draft.
 */
const open = defineModel<boolean>({ required: true })
const store = useReportSearchStore()

const draft = ref<Filters>({})
const previewed = ref<SearchResponse | null>(null)
const counting = ref(false)
const previewFailed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const facets = computed(() => previewed.value?.facets ?? store.facets)
const total = computed(() => previewed.value?.total ?? store.total)
const hasDraft = computed(() => Object.keys(draft.value).length > 0)

const applyLabel = computed(() => {
  if (previewFailed.value) return 'Show results'
  if (total.value === 0) return 'No matching reports'
  return `Show ${total.value} ${total.value === 1 ? 'report' : 'reports'}`
})

watch(
  open,
  (isOpen) => {
    clearTimeout(timer)
    if (!isOpen) return
    draft.value = { ...store.filters }
    previewed.value = null
    previewFailed.value = false
    counting.value = false
  },
  { immediate: true },
)

function updateDraft(next: Filters) {
  draft.value = pruneFilters(next)
  counting.value = true
  clearTimeout(timer)
  timer = setTimeout(refreshCounts, 150)
}

async function refreshCounts() {
  const requested = draft.value
  try {
    const result = await store.preview(requested)
    if (!result || requested !== draft.value) return
    previewed.value = result
    previewFailed.value = false
  } catch {
    previewFailed.value = true
  }
  if (requested === draft.value) counting.value = false
}

function change(key: string, values: string[]) {
  const { [key]: _removed, ...rest } = draft.value
  updateDraft(values.length ? { ...rest, [key]: values } : rest)
}

function apply() {
  store.setFilters(draft.value)
  open.value = false
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <v-dialog v-model="open" class="tray" aria-label="Filters" transition="slide-x-reverse-transition" scrollable>
    <v-card rounded="0">
      <v-toolbar tag="div" color="header" density="comfortable" title="Filters">
        <v-btn icon="mdi-close" aria-label="Close without applying" @click="open = false" />
      </v-toolbar>
      <v-divider />
      <v-card-text class="pa-0">
        <FacetPanels
          v-if="facets.length"
          :facets="facets"
          :filters="draft"
          :initially-open="4"
          @change="change"
        />
      </v-card-text>
      <v-divider />
      <p class="d-sr-only" role="status">{{ hasDraft && !counting ? applyLabel : '' }}</p>
      <v-card-actions class="pa-4">
        <v-btn :disabled="!hasDraft" @click="updateDraft({})">Reset</v-btn>
        <v-spacer />
        <v-btn
          color="primary"
          variant="flat"
          size="large"
          :loading="counting"
          :disabled="!previewFailed && total === 0"
          @click="apply"
        >
          {{ applyLabel }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style>
/* Right-aligned, so the left edge of the results stays visible behind it. */
.tray.v-dialog {
  justify-content: flex-end;
}
.tray.v-dialog > .v-overlay__content {
  width: min(420px, calc(100vw - 40px));
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
}
.tray.v-dialog > .v-overlay__content > .v-card {
  height: 100%;
  max-height: none;
}
</style>
