<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import { newCondition, newGroup, type FieldInfo, type Rule, type RuleGroup } from '@/api/rules'
import { focusIfLost } from '@/composables/focus'
import ConditionRow from './ConditionRow.vue'

/**
 * Conditions joined by "all" or "any". The outer group can hold inner groups,
 * and inner groups hold only conditions, so nesting stays one level deep.
 */
const props = defineProps<{ group: RuleGroup; fields: FieldInfo[]; inner?: boolean }>()
const emit = defineEmits<{ change: [group: RuleGroup]; remove: [] }>()

const setRules = (rules: Rule[]) => emit('change', { ...props.group, rules })
const replaceRule = (rule: Rule) =>
  setRules(props.group.rules.map((r) => (r.id === rule.id ? rule : r)))

const editor = useTemplateRef('editor')

/** The new condition is where the user carries on. */
async function focusLastRule() {
  await nextTick()
  const rules = [...(editor.value?.children ?? [])].filter((el) => el.matches('.row, .inner'))
  rules.at(-1)?.querySelector<HTMLElement>('input:not([type=hidden])')?.focus()
}

function removeRule(rule: Rule) {
  const rules = props.group.rules.filter((r) => r.id !== rule.id)
  if (props.inner && !rules.length) emit('remove')
  else {
    setRules(rules)
    void focusIfLost(() => editor.value?.querySelector<HTMLElement>(':scope > .actions button'))
  }
}

function addCondition() {
  const [field] = props.fields
  if (field) setRules([...props.group.rules, newCondition(field)])
  void focusLastRule()
}

function addGroup() {
  const [field] = props.fields
  // An inner group is only useful if it joins its conditions the other way.
  const match = props.group.match === 'all' ? 'any' : 'all'
  if (field) setRules([...props.group.rules, newGroup(match, [newCondition(field)])])
  void focusLastRule()
}
</script>

<template>
  <div ref="editor" :class="{ inner }" role="group" :aria-label="inner ? 'Condition group' : 'Query'">
    <div class="d-flex flex-wrap align-center ga-2 mb-3">
      <span>Match</span>
      <v-btn-toggle
        role="group"
        aria-label="Match all or any"
        :model-value="group.match"
        mandatory
        density="compact"
        variant="outlined"
        color="primary"
        divided
        @update:model-value="emit('change', { ...group, match: $event })"
      >
        <v-btn value="all" :aria-pressed="group.match === 'all'">All</v-btn>
        <v-btn value="any" :aria-pressed="group.match === 'any'">Any</v-btn>
      </v-btn-toggle>
      <span>of these conditions</span>
      <v-spacer />
      <v-btn v-if="inner" variant="text" size="small" @click="emit('remove')">Remove group</v-btn>
    </div>

    <template v-for="(rule, index) in group.rules" :key="rule.id">
      <p v-if="index > 0" class="joiner text-label-medium">
        {{ group.match === 'all' ? 'and' : 'or' }}
      </p>
      <RuleGroupEditor
        v-if="rule.kind === 'group'"
        :group="rule"
        :fields="fields"
        inner
        @change="replaceRule"
        @remove="removeRule(rule)"
      />
      <ConditionRow
        v-else
        :condition="rule"
        :fields="fields"
        @change="replaceRule"
        @remove="removeRule(rule)"
      />
    </template>
    <p v-if="!group.rules.length" class="text-body-medium">
      No conditions yet, so every report matches.
    </p>

    <div class="actions d-flex flex-wrap ga-2 mt-3">
      <v-btn variant="tonal" color="primary" prepend-icon="mdi-plus" @click="addCondition">
        Add condition
      </v-btn>
      <v-btn v-if="!inner && group.rules.length" variant="text" color="primary" @click="addGroup">
        Add group
      </v-btn>
    </div>
  </div>
</template>

<style scoped>
.inner {
  padding: 12px;
  border: 1px solid rgba(var(--v-theme-primary), 0.35);
  border-radius: 6px;
  background: rgba(var(--v-theme-primary), 0.04);
}
.joiner {
  margin: 6px 0 6px 4px;
}
</style>
