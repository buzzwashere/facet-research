<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Facet, FacetOption } from '@/api/types'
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
</script>

<template>
  <NearControl
    v-if="facet.type === 'near'"
    :facet="facet"
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
  />

  <v-radio-group
    v-else-if="facet.type === 'single'"
    :model-value="modelValue[0] ?? ''"
    :aria-label="facet.label"
    @update:model-value="emit('update:modelValue', $event ? [String($event)] : [])"
  >
    <v-radio value="" label="Any time" />
    <v-radio
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :disabled="isDisabled(option)"
    >
      <template #label>
        <span class="option-label">{{ option.label }}</span>
        <span class="option-count">{{ option.count }}</span>
      </template>
    </v-radio>
  </v-radio-group>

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
        <span class="option-count">{{ option.count }}</span>
      </template>
    </v-checkbox>
    <p v-if="!visibleOptions.length" class="text-body-small py-2">Nothing matches.</p>
    <v-btn
      v-if="options.length > COLLAPSED_COUNT && !find"
      :aria-expanded="expanded"
      variant="text"
      size="small"
      color="primary"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Show fewer' : `Show all ${options.length}` }}
    </v-btn>
  </div>
</template>

<style scoped>
:deep(.v-selection-control .v-label) {
  width: 100%;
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
