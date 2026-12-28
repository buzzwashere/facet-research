<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { PORTFOLIO_URL } from '@/config'

/** Stays in view on desktop. On phones it comes after the content, to save space. */
const { mdAndUp } = useDisplay()
</script>

<template>
  <!-- The key rebuilds the footer, because Vuetify cannot switch "app" on later. -->
  <v-footer
    :key="String(mdAndUp)"
    :app="mdAndUp"
    height="28"
    border="t"
    color="header"
    class="footer text-body-small"
  >
    <a :href="PORTFOLIO_URL" target="_blank" rel="noopener">2026 buzz.was.here<span class="d-sr-only"> (opens in a new tab)</span></a>
  </v-footer>
</template>

<style scoped>
.footer {
  flex: none;
  justify-content: center;
  padding-block: 0;
}
a {
  color: rgb(var(--v-theme-primary));
}
</style>
