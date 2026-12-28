<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import AppFooter from '@/components/AppFooter.vue'
import SearchField from '@/components/SearchField.vue'
import SkipLink from '@/components/SkipLink.vue'
import { focusIfLost } from '@/composables/focus'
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

// A browser announces a new page by itself, but not a change of route.
const route = useRoute()
const announcement = ref('')
watch(
  () => route.name,
  (_name, before) => {
    if (!before) return
    announcement.value = `${route.meta.title} page`
    void focusIfLost(() => document.getElementById('main'))
  },
  { flush: 'post' },
)

const isSearchPage = (name: string) => name !== 'home' && name !== 'query-builder'
const layouts = [
  { name: 'home', title: 'Overview' },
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
    <SkipLink target="main">Skip to main content</SkipLink>
    <p class="d-sr-only" role="status">{{ announcement }}</p>
    <v-app-bar flat border="b" density="comfortable" color="header">
      <template #prepend>
        <img class="app-icon ms-2 ms-md-4" src="/icon.svg" alt="" width="28" height="28" />
      </template>
      <v-app-bar-title class="d-none d-lg-block">Facet Research</v-app-bar-title>
      <!-- These look like tabs but are links to pages, so the tab roles are removed. -->
      <nav class="layouts" aria-label="Layouts">
        <v-tabs color="primary" :role="null" show-arrows>
          <!-- The query goes along, so the same search shows in every layout. -->
          <v-tab
            v-for="layout in layouts"
            :key="layout.name"
            :to="{ name: layout.name, query: isSearchPage(layout.name) ? store.query : {} }"
            :role="null"
            :aria-selected="null"
            :aria-current="$route.name === layout.name ? 'page' : undefined"
            tabindex="0"
          >
            {{ layout.title }}
          </v-tab>
        </v-tabs>
      </nav>
      <template #append>
        <v-btn
          :icon="preferences.theme === 'dark' ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          :aria-label="themeButtonLabel"
          :title="themeButtonLabel"
          @click="preferences.toggleTheme()"
        />
      </template>
    </v-app-bar>
    <v-main id="main" tabindex="-1">
      <v-container fluid class="page px-3 px-md-5">
        <h1 v-if="$route.meta.hiddenTitle" class="d-sr-only">{{ $route.meta.title }}</h1>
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

.app-icon {
  display: block;
  flex: none;
}
.layouts {
  min-width: 0;
}

/*
 * Accessibility, for WCAG 2.1 AA. Everything that can have focus shows a solid
 * outline, control borders have a contrast of at least 3 to 1, and the chosen
 * page or view is filled in, so it does not depend on seeing a slight tint.
 */
:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
/*
 * Report titles are tab stops, so keyboard users can go from result to result.
 * Each kind of result sets a scroll margin that brings the rest of it into view.
 */
.report-title {
  width: fit-content;
  max-width: 100%;
  border-radius: 2px;
}
/* These sit in boxes that would cut off an outline around them. */
.v-tab:focus-visible,
.v-expansion-panel-title:focus-visible,
.fit-scroll:focus-visible {
  outline-offset: -2px;
}
.v-btn-toggle .v-btn:focus-visible {
  outline-color: currentColor;
  outline-offset: -5px;
}
/* The undo message has the opposite background color of the page. */
.v-snackbar .v-btn:focus-visible {
  outline-color: currentColor;
}
/* Fields draw their own focus border, and regions only take focus from a script. */
.v-field input:focus-visible,
[tabindex='-1']:focus-visible {
  outline: none;
}
/* The real checkbox is invisible, so its icon gets the outline. */
.v-selection-control--focus-visible .v-selection-control__input {
  border-radius: 4px;
  outline: 2px solid rgb(var(--v-theme-primary));
}
.v-field:not(.v-field--focused, .v-field--error, .v-field--disabled) .v-field__outline {
  --v-field-border-opacity: 0.6;
}
.v-btn-group,
.v-btn-group .v-btn:not(:last-child) {
  border-color: rgba(var(--v-theme-on-surface), 0.6);
}
.v-pagination__item--is-active .v-btn,
.v-btn-toggle .v-btn--active {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary)) !important;
}
.v-pagination__item--is-active .v-btn__overlay,
.v-btn-toggle .v-btn--active .v-btn__overlay {
  opacity: 0;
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
