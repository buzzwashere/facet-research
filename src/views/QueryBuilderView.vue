<script setup lang="ts">
import { computed, ref } from 'vue'
import ResultsPanel from '@/components/ResultsPanel.vue'
import RuleGroupEditor from '@/components/RuleGroupEditor.vue'
import SavedSearchList from '@/components/SavedSearchList.vue'
import { useQueryBuilderStore } from '@/stores/queryBuilder'
import { useReportSearchStore } from '@/stores/reportSearch'

/** Conditions combined with and/or, which can be saved and opened again. */
const store = useQueryBuilderStore()
const shared = useReportSearchStore()
void store.start(shared.filters)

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

function askName() {
  name.value = ''
  naming.value = true
}

async function save() {
  if (!canSave.value || saving.value) return
  saving.value = true
  if (await store.saveAs(name.value.trim())) naming.value = false
  saving.value = false
}

function undo() {
  store.notice?.undo?.()
  store.notice = null
}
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
            <h1 class="text-title-large">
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

    <v-dialog v-model="naming" max-width="440">
      <v-card title="Save search">
        <v-card-text>
          <v-text-field
            v-model="name"
            autofocus
            label="Name"
            maxlength="60"
            hide-details="auto"
            :error-messages="nameProblem"
            @keydown.enter="save"
          />
        </v-card-text>
        <v-card-actions>
          <v-btn @click="naming = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!canSave" :loading="saving" @click="save">
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      :model-value="store.notice !== null"
      :timeout="store.notice?.undo ? 8000 : 4000"
      @update:model-value="store.notice = null"
    >
      {{ store.notice?.text }}
      <template v-if="store.notice?.undo" #actions>
        <v-btn variant="text" @click="undo">Undo</v-btn>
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
