<script setup lang="ts">
import { describeRules } from '@/api/rules'
import { useQueryBuilderStore } from '@/stores/queryBuilder'

const store = useQueryBuilderStore()
</script>

<template>
  <section aria-labelledby="saved-heading">
    <h2 id="saved-heading" class="text-title-medium mb-2">Saved searches</h2>
    <p v-if="!store.saved.length" class="text-body-medium">
      Nothing saved yet. Build a query and press Save.
    </p>
    <ul>
      <li
        v-for="search in store.saved"
        :key="search.id"
        :class="{ current: search.id === store.current?.id }"
      >
        <button
          type="button"
          :aria-current="search.id === store.current?.id"
          @click="store.open(search)"
        >
          <span class="text-title-small">{{ search.name }}</span>
          <span class="description text-body-small">{{ describeRules(search.rules, store.fields) }}</span>
        </button>
        <v-btn
          icon="mdi-delete-outline"
          variant="text"
          size="small"
          :aria-label="`Delete ${search.name}`"
          @click="store.remove(search)"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped>
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.14);
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
}
li.current {
  border-color: rgb(var(--v-theme-primary));
  border-left-width: 5px;
}
button[type='button']:first-child {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 12px;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.description::first-letter {
  text-transform: uppercase;
}
</style>
