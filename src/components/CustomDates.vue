<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { formatDateRange, parseDateRange } from '@/api/dates'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Start and end date boxes. Nothing changes until Save. `modelValue` is '' before the first save. */
const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ save: [value: string]; cancel: [] }>()

const store = useReportSearchStore()
const form = useTemplateRef('form')
const start = ref('')
const end = ref('')

/** Back to the saved dates, or to the last ones used. */
function reset() {
  const saved = parseDateRange(props.modelValue || store.lastDates)
  start.value = saved?.start ?? ''
  end.value = saved?.end ?? ''
}
watch(() => props.modelValue, reset, { immediate: true })

// Picking Custom near the bottom of a panel would otherwise open the boxes out of sight.
onMounted(() => {
  if (!props.modelValue) form.value?.scrollIntoView({ block: 'nearest' })
})

const draft = computed(() => formatDateRange({ start: start.value ?? '', end: end.value ?? '' }))
const isValid = computed(() => parseDateRange(draft.value) !== null)
const isUnsaved = computed(() => draft.value !== props.modelValue)
const endError = computed(() =>
  start.value && end.value && end.value < start.value ? 'The end is before the start' : undefined,
)

function save() {
  if (!isValid.value) return
  // The tray does not apply its choices right away, so the store would not see these dates.
  store.rememberDates(draft.value)
  emit('save', draft.value)
}
function cancel() {
  reset()
  emit('cancel')
}
</script>

<template>
  <form
    ref="form"
    class="d-flex flex-column ga-3 pt-3"
    aria-label="Custom dates"
    @submit.prevent="save"
  >
    <v-text-field v-model="start" type="date" label="Start date" :max="end || undefined" />
    <v-text-field
      v-model="end"
      type="date"
      label="End date"
      :min="start || undefined"
      :error-messages="endError"
      :aria-invalid="Boolean(endError)"
      hide-details="auto"
    />
    <p class="d-sr-only" role="alert">{{ endError }}</p>
    <div v-if="isUnsaved" class="d-flex justify-end ga-2">
      <v-btn size="small" variant="text" @click="cancel">Cancel</v-btn>
      <v-btn size="small" variant="flat" color="primary" type="submit" :disabled="!isValid">Save</v-btn>
    </div>
  </form>
</template>
