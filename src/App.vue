<script setup lang="ts">
import { computed, watch } from 'vue'
import { useTheme } from 'vuetify'
import AppFooter from '@/components/AppFooter.vue'
import SearchField from '@/components/SearchField.vue'
import { useSearchUrlSync } from '@/composables/useSearchUrlSync'
import { usePreferencesStore } from '@/stores/preferences'
import { useReportSearchStore } from '@/stores/reportSearch'

const store = useReportSearchStore()
useSearchUrlSync()

const preferences = usePreferencesStore()
const vuetifyTheme = useTheme()
watch(
  () => preferences.theme,
  (name) => {
    vuetifyTheme.change(name)
    // Scrollbars and the browser's own date picker follow this.
    document.documentElement.style.colorScheme = name
  },
  { immediate: true },
)

const themeButtonLabel = computed(() =>
  preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
)

const layouts = [
  { name: 'sidebar', title: 'Sidebar' },
  { name: 'toolbar', title: 'Toolbar' },
  { name: 'tray', title: 'Filter tray' },
  { name: 'search-box', title: 'Search box' },
  { name: 'category', title: 'Category' },
  { name: 'query-builder', title: 'Query builder' },
  { name: 'guided', title: 'Guided' },
]
</script>

<template>
  <v-app>
    <v-app-bar flat border="b" density="comfortable" color="header">
      <v-app-bar-title class="d-none d-lg-block">Facet Research</v-app-bar-title>
      <v-tabs color="primary" aria-label="Layouts" show-arrows>
        <v-tab :to="{ name: 'home' }">Overview</v-tab>
        <!-- The query goes along, so the same search shows in every layout. -->
        <v-tab
          v-for="layout in layouts"
          :key="layout.name"
          :to="{ name: layout.name, query: layout.name === 'query-builder' ? {} : store.query }"
        >
          {{ layout.title }}
        </v-tab>
      </v-tabs>
      <template #append>
        <v-btn
          :icon="preferences.theme === 'dark' ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          :aria-label="themeButtonLabel"
          :title="themeButtonLabel"
          @click="preferences.toggleTheme()"
        />
      </template>
    </v-app-bar>
    <v-main>
      <v-container fluid class="page px-3 px-md-5">
        <SearchField v-if="$route.meta.searchField" class="mb-4" />
        <router-view />
      </v-container>
    </v-main>
    <AppFooter />
  </v-app>
</template>

<style>
/* Vuetify leaves a gap where the scrollbar was while an overlay is open. */
html {
  background: rgb(var(--v-theme-background));
}

/* As many equal columns as fit, so cards fill any page width. */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--card-width, 340px)), 1fr));
  gap: 16px;
}

/* A side panel next to the main content. */
.split {
  display: flex;
  align-items: flex-start;
  gap: 24px;
}
.split-side {
  flex: 0 0 280px;
}
.split-main {
  flex: 1;
  min-width: 0;
}

/*
 * On desktop the page never scrolls. It is as tall as the window, "fit" boxes
 * share that height, and "fit-scroll" boxes scroll inside it. Phones and very
 * short windows scroll the page as usual. 840px is Vuetify's "md" breakpoint.
 */
@media (min-width: 840px) and (min-height: 500px) {
  .page,
  .fit {
    display: flex;
    flex-direction: column;
  }
  .page {
    height: calc(100dvh - var(--v-layout-top, 0px) - var(--v-layout-bottom, 0px));
    overflow: hidden;
  }
  .page > *,
  .fit > * {
    flex: none;
  }
  .page > .fit,
  .page > .fit-scroll,
  .page > .split,
  .fit > .fit,
  .fit > .fit-scroll,
  .fit > .split {
    flex: 1 1 0;
    min-height: 0;
  }
  .fit-scroll,
  .split-side {
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .split {
    align-items: stretch;
  }
  .fit-half {
    display: flex;
    flex-direction: column;
    max-height: 50%;
  }
  .fit-half > .fit-scroll {
    min-height: 0;
  }
}
</style>
