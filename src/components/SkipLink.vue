<script setup lang="ts">
import { focusRegion } from '@/composables/focus'

/** Lets keyboard users jump past repeated controls. Hidden until it has focus. */
defineProps<{ target: string }>()
</script>

<template>
  <a class="skip" :href="`#${target}`" @click.prevent="focusRegion(target)"><slot /></a>
</template>

<style scoped>
.skip {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 3000;
  padding: 8px 16px;
  border-radius: 6px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}
.skip:not(:focus) {
  transform: translateY(-200%);
}
</style>
