<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useReportSearchStore } from '@/stores/reportSearch'

const store = useReportSearchStore()
const text = ref(store.q)
let timer: ReturnType<typeof setTimeout> | undefined

// Follow outside changes (Back button, links) without disturbing typing.
watch(
  () => store.q,
  (q) => {
    if (q !== text.value.trim()) text.value = q
  },
)

function submit() {
  clearTimeout(timer)
  store.setText(text.value)
}

function onInput(value: string | null) {
  text.value = value ?? ''
  clearTimeout(timer)
  timer = setTimeout(submit, 350)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <v-text-field
    :model-value="text"
    label="Search news reports"
    prepend-inner-icon="mdi-magnify"
    bg-color="surface"
    clearable
    @update:model-value="onInput"
    @keydown.enter="submit"
  />
</template>
