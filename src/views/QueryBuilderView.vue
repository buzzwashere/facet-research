<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import RuleGroupEditor from '@/components/RuleGroupEditor.vue'
import SavedSearchList from '@/components/SavedSearchList.vue'
import { focusIfLost, focusInside } from '@/composables/focus'
import { useQueryBuilderStore } from '@/stores/queryBuilder'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Conditions combined with and/or, which can be saved and opened again. */
const store = useQueryBuilderStore()
const shared = useReportSearchStore()
void store.start(shared.filters)

const heading = useTemplateRef('heading')
const naming = ref(false)
const name = ref('')
const saving = ref(false)

const nameProblem = computed(() => {
  const wanted = name.value.trim().toLowerCase()
  return store.saved.some((s) => s.name.toLowerCase() === wanted)
    ? 'You already have a search with this name.'
    : ''
})
const canSave = computed(() => name.value.trim() !== '' && !nameProblem.value)

let opener: HTMLElement | null = null
function askName() {
  opener = document.activeElement as HTMLElement | null
  name.value = ''
  naming.value = true
}

// Back to the button that opened the dialog, or to the query's name if it is gone.
watch(naming, async (isOpen) => {
  if (isOpen) return
  await nextTick()
  const usable = opener?.isConnected && opener !== document.body && !opener.matches(':disabled')
  ;(usable ? opener : heading.value)?.focus()
})

async function save() {
  if (!canSave.value || saving.value) return
  saving.value = true
  if (await store.saveAs(name.value.trim())) naming.value = false
  saving.value = false
}

function closeNotice() {
  store.notice = null
  void focusIfLost(() => heading.value)
}
function undo() {
  store.notice?.undo?.()
  closeNotice()
}
// Deleting or clearing removes the button that was used. Undo is the likely next step.
watch(
  () => store.notice,
  (notice) => {
    if (notice?.undo && document.activeElement === document.body) focusInside('notice-actions')
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="fit">
    <v-alert v-if="store.setupError" type="error" variant="tonal" :text="store.setupError">
      <template #append>
        <v-btn variant="text" @click="store.start(shared.filters)">Try again</v-btn>
      </template>
    </v-alert>
    <v-skeleton-loader v-else-if="!store.fields.length" type="article, actions" />

    <div v-else class="split layout">
      <SavedSearchList class="split-side saved" />
      <div class="split-main fit">
        <v-card class="fit-half pa-4 mb-4" border flat>
          <div class="d-flex flex-wrap align-center ga-2 mb-4">
            <h1 ref="heading" class="text-title-large" tabindex="-1">
              {{ store.current?.name ?? 'New query' }}
            </h1>
            <span v-if="store.hasUnsavedChanges" class="text-body-small">Not saved</span>
            <v-spacer />
            <v-btn
              v-if="store.current || store.rules.rules.length"
              variant="text"
              @click="store.clearAll()"
            >
              {{ store.current ? 'New query' : 'Clear' }}
            </v-btn>
            <v-btn
              v-if="store.current && store.hasUnsavedChanges"
              color="primary"
              variant="flat"
              :disabled="store.isEmpty"
              @click="store.saveChanges()"
            >
              Save changes
            </v-btn>
            <v-btn
              color="primary"
              :variant="store.current ? 'text' : 'flat'"
              :disabled="store.isEmpty"
              @click="askName"
            >
              {{ store.current ? 'Save as new' : 'Save' }}
            </v-btn>
          </div>
          <RuleGroupEditor
            class="fit-scroll"
            :group="store.rules"
            :fields="store.fields"
            @change="store.rules = $event"
          />
        </v-card>
        <ResultsPanel :source="store" hide-active-filters />
      </div>
    </div>

    <v-dialog v-model="naming" aria-label="Save search" max-width="440">
      <v-card title="Save search">
        <v-card-text>
          <v-text-field
            v-model="name"
            autofocus
            label="Name"
            maxlength="60"
            hide-details="auto"
            :error-messages="nameProblem"
            :aria-invalid="Boolean(nameProblem)"
            @keydown.enter="save"
          />
        </v-card-text>
        <p class="d-sr-only" role="alert">{{ nameProblem }}</p>
        <v-card-actions>
          <v-btn @click="naming = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!canSave" :loading="saving" @click="save">
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- An offer to undo stays until it is closed, so nobody has to hurry. -->
    <v-snackbar
      :model-value="store.notice !== null"
      :timeout="store.notice?.undo ? -1 : 4000"
      @update:model-value="store.notice = null"
    >
      {{ store.notice?.text }}
      <template v-if="store.notice?.undo" #actions>
        <div id="notice-actions">
          <v-btn variant="text" @click="undo">Undo</v-btn>
          <v-btn variant="text" @click="closeNotice">Close</v-btn>
        </div>
      </template>
    </v-snackbar>
  </div>
</template>

<style scoped>
@media (max-width: 839px) {
  .layout {
    flex-direction: column;
    align-items: stretch;
  }
  .saved {
    flex: none;
  }
}
</style>
