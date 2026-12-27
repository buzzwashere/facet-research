<script setup lang="ts">
import { computed } from 'vue'
import { DEFAULT_RADIUS_KM, formatCoordinates, formatNear, parseNear } from '@/api/near'
import type { NearFacet } from '@/api/types'

const props = defineProps<{
  facet: Pick<NearFacet, 'places' | 'radiiKm'>
  modelValue: string[]
  /** Side by side instead of stacked. */
  inline?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [values: string[]] }>()

const current = computed(() => parseNear(props.modelValue[0]))
const centerKey = (point: { lat: number; lon: number }) => `${point.lat},${point.lon}`

const centers = computed(() => {
  const places = props.facet.places.map((p) => ({ title: p.name, value: centerKey(p) }))
  const point = current.value
  // The search box can set a point that is not one of the named places.
  return point && !places.some((p) => p.value === centerKey(point))
    ? [{ title: formatCoordinates(point), value: centerKey(point) }, ...places]
    : places
})
const radii = computed(() => props.facet.radiiKm.map((km) => ({ title: `${km} km`, value: km })))

function setCenter(center: string | null) {
  const [lat, lon] = (center ?? '').split(',').map(Number)
  const km = current.value?.km ?? DEFAULT_RADIUS_KM
  emit(
    'update:modelValue',
    center && lat !== undefined && lon !== undefined ? [formatNear({ lat, lon, km })] : [],
  )
}

function setRadius(km: number) {
  if (current.value) emit('update:modelValue', [formatNear({ ...current.value, km })])
}
</script>

<template>
  <div class="d-flex ga-3" :class="inline ? 'flex-wrap' : 'flex-column pt-2'">
    <v-autocomplete
      :style="inline ? { flex: '2 1 180px' } : undefined"
      label="Near"
      density="compact"
      variant="outlined"
      hide-details
      clearable
      :items="centers"
      :model-value="current ? centerKey(current) : null"
      @update:model-value="setCenter"
    />
    <v-select
      :style="inline ? { flex: '1 1 120px' } : undefined"
      label="Within"
      :items="radii"
      :disabled="!current"
      :model-value="current?.km ?? DEFAULT_RADIUS_KM"
      @update:model-value="setRadius"
    />
  </div>
</template>
