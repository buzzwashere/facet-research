<script setup lang="ts">
import { computed } from 'vue'
import { newCondition, OPERATORS, type Condition, type FieldInfo, type Operator } from '@/api/rules'
import NearControl from './NearControl.vue'

/** One line of the query builder: field, operator, value. */
const props = defineProps<{ condition: Condition; fields: FieldInfo[] }>()
const emit = defineEmits<{ change: [condition: Condition]; remove: [] }>()

const field = computed(() => props.fields.find((f) => f.key === props.condition.field))
const operators = computed(() => (field.value ? OPERATORS[field.value.kind] : []))
const isDay = (operator: Operator) => operator === 'onOrAfter' || operator === 'before'

function setField(key: string) {
  const next = props.fields.find((f) => f.key === key)
  if (next) emit('change', { ...newCondition(next), id: props.condition.id })
}

function setOperator(operator: Operator) {
  // "Last 7 days" and a calendar date do not share a value.
  const keepsValue = isDay(operator) === isDay(props.condition.operator)
  emit('change', {
    ...props.condition,
    operator,
    values: keepsValue ? props.condition.values : [],
  })
}

const setValues = (values: string[]) => emit('change', { ...props.condition, values })
const setValue = (value: string | null) => setValues(value ? [value] : [])
</script>

<template>
  <div class="row" role="group" :aria-label="`Condition on ${field?.label ?? 'a field'}`">
    <v-select
      class="field"
      label="Field"
      :items="fields"
      item-title="label"
      item-value="key"
      :model-value="condition.field"
      @update:model-value="setField"
    />
    <v-select
      class="operator"
      label="Test"
      :items="operators"
      :model-value="condition.operator"
      @update:model-value="setOperator"
    />

    <NearControl
      v-if="field?.kind === 'near'"
      class="value"
      inline
      :facet="field"
      :model-value="condition.values"
      @update:model-value="setValues"
    />
    <v-text-field
      v-else-if="field?.kind === 'text'"
      class="value"
      label="Text"
      :model-value="condition.values[0] ?? ''"
      @update:model-value="setValue"
    />
    <v-text-field
      v-else-if="condition.operator === 'lastDays'"
      class="value"
      label="Number of days"
      type="number"
      min="1"
      suffix="days"
      :model-value="condition.values[0] ?? ''"
      @update:model-value="setValue"
    />
    <v-text-field
      v-else-if="field?.kind === 'date'"
      class="value"
      label="Date"
      type="date"
      :model-value="condition.values[0] ?? ''"
      @update:model-value="setValue"
    />
    <v-autocomplete
      v-else
      class="value"
      label="Values"
      density="compact"
      variant="outlined"
      hide-details
      multiple
      chips
      closable-chips
      clear-on-select
      :items="field?.options ?? []"
      item-title="label"
      item-value="value"
      :model-value="condition.values"
      @update:model-value="setValues([...$event])"
    />

    <v-btn
      icon="mdi-close"
      variant="text"
      size="small"
      :aria-label="`Remove condition on ${field?.label ?? 'a field'}`"
      @click="emit('remove')"
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.field,
.operator {
  flex: 1 1 150px;
  max-width: 200px;
}
.value {
  flex: 3 1 240px;
  min-width: 0;
}
</style>
