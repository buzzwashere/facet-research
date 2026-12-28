<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { parseDateRange } from '@/api/dates'
import type { Facet, FacetOption } from '@/api/types'
import { focusIfLost } from '@/composables/focus'
import CustomDates from './CustomDates.vue'
import NearControl from './NearControl.vue'

/** The input for one facet. The layouts use it and differ only in where it sits. */
const props = defineProps<{ facet: Facet; modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [values: string[]] }>()

const COLLAPSED_COUNT = 6
/** Longer lists also get a box to find a value by name. */
const SEARCHABLE_COUNT = 12

const expanded = ref(false)
const find = ref('')

const options = computed(() => (props.facet.type === 'near' ? [] : props.facet.options))
const visibleOptions = computed(() => {
  const wanted = (find.value ?? '').trim().toLowerCase()
  if (wanted) return options.value.filter((o) => o.label.toLowerCase().includes(wanted))
  if (expanded.value) return options.value
  return options.value.filter((o, i) => i < COLLAPSED_COUNT || isSelected(o))
})

const isSelected = (option: FacetOption) => props.modelValue.includes(option.value)
// A selected value stays enabled at 0 results so it can always be cleared.
const isDisabled = (option: FacetOption) => option.count === 0 && !isSelected(option)

function toggle(option: FacetOption) {
  emit(
    'update:modelValue',
    isSelected(option)
      ? props.modelValue.filter((v) => v !== option.value)
      : [...props.modelValue, option.value],
  )
}

// Facets where one value is chosen
const CUSTOM = 'custom'
const current = computed(() => props.modelValue[0] ?? '')
const savedRange = computed(() => (parseDateRange(current.value) ? current.value : ''))
/** Custom is picked but not saved yet, so the previous choice still applies. */
const choosingDates = ref(false)
watch(current, () => {
  choosingDates.value = false
})
const picked = computed(() => (choosingDates.value || savedRange.value ? CUSTOM : current.value))

function pick(value: unknown) {
  choosingDates.value = value === CUSTOM && !savedRange.value
  if (value !== CUSTOM) emit('update:modelValue', value ? [String(value)] : [])
}

// Save and Cancel disappear once used, so focus goes back to the chosen option.
const single = useTemplateRef('single')
const focusPicked = () =>
  focusIfLost(() => single.value?.querySelector<HTMLElement>('input[type=radio]:checked'))

function saveDates(range: string) {
  emit('update:modelValue', [range])
  void focusPicked()
}
function cancelDates() {
  choosingDates.value = false
  void focusPicked()
}
</script>

<template>
  <NearControl
    v-if="facet.type === 'near'"
    :facet="facet"
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  />

  <div v-else-if="facet.type === 'single'" ref="single">
    <v-radio-group :model-value="picked" :aria-label="facet.label" @update:model-value="pick">
      <v-radio value="" label="Any time" />
      <v-radio
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="isDisabled(option)"
      >
        <template #label>
          <span class="option-label">{{ option.label }}</span>
          <span class="option-count"><span class="d-sr-only">, </span>{{ option.count }}<span class="d-sr-only">{{ option.count === 1 ? ' report' : ' reports' }}</span></span>
        </template>
      </v-radio>
      <v-radio v-if="facet.customDates" :value="CUSTOM" label="Custom" />
    </v-radio-group>
    <CustomDates
      v-if="picked === CUSTOM"
      :model-value="savedRange"
      @save="saveDates"
      @cancel="cancelDates"
    />
  </div>

  <div v-else role="group" :aria-label="facet.label">
    <v-text-field
      v-if="options.length > SEARCHABLE_COUNT"
      v-model="find"
      class="mb-2"
      :label="`Find in ${facet.label.toLowerCase()}`"
      clearable
    />
    <v-checkbox
      v-for="option in visibleOptions"
      :key="option.value"
      :model-value="isSelected(option)"
      :disabled="isDisabled(option)"
      @update:model-value="toggle(option)"
    >
      <template #label>
        <span class="option-label">{{ option.label }}</span>
        <span class="option-count"><span class="d-sr-only">, </span>{{ option.count }}<span class="d-sr-only">{{ option.count === 1 ? ' report' : ' reports' }}</span></span>
      </template>
    </v-checkbox>
    <p v-if="!visibleOptions.length" class="text-body-small py-2" role="status">Nothing matches.</p>
    <v-btn
      v-if="options.length > COLLAPSED_COUNT && !find"
      :aria-expanded="expanded"
      class="show-all"
      variant="text"
      size="small"
      color="primary"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Show fewer' : `Show all ${options.length}` }}
      <span class="d-sr-only">&nbsp;options for {{ facet.label }}</span>
    </v-btn>
  </div>
</template>

<style scoped>
/* Compact rows. Phones keep taller ones, which are easier to tap. */
:deep(.v-selection-control) {
  --v-selection-control-size: 24px;
  min-height: 28px;
}
:deep(.v-selection-control__input > .v-icon) {
  font-size: 20px;
}
:deep(.v-selection-control .v-label) {
  font-size: 0.875rem;
}
@media (max-width: 839px) {
  :deep(.v-selection-control) {
    min-height: 36px;
  }
}
:deep(.v-selection-control .v-label) {
  width: 100%;
}
.show-all {
  font-size: 0.875rem;
}
.option-label {
  flex: 1;
}
.option-count {
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  padding-inline: 8px 4px;
}
</style>
