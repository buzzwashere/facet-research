import { nextDay, parseDateRange } from './dates'
import { describeNear, parseNear, type Place } from './near'
import type { Filters } from './types'

/** The query builder's language: conditions combined with "all" or "any", in groups. */

export type FieldKind = 'choice' | 'list' | 'text' | 'date' | 'near'

export type Operator =
  | 'any'
  | 'all'
  | 'none'
  | 'contains'
  | 'notContains'
  | 'lastDays'
  | 'onOrAfter'
  | 'before'
  | 'within'
  | 'notWithin'

export interface Condition {
  kind: 'condition'
  id: string
  field: string
  operator: Operator
  /** Several for choices and lists, otherwise one. */
  values: string[]
}

export interface RuleGroup {
  kind: 'group'
  id: string
  match: 'all' | 'any'
  rules: Rule[]
}

export type Rule = Condition | RuleGroup

export interface FieldInfo {
  key: string
  label: string
  kind: FieldKind
  /** For choices and lists. */
  options: { value: string; label: string }[]
  /** For "near". */
  places: Place[]
  radiiKm: number[]
}

export interface SavedSearch {
  id: string
  name: string
  rules: RuleGroup
}

/** The first operator of each kind is the default. */
export const OPERATORS: Record<FieldKind, { value: Operator; title: string }[]> = {
  choice: [
    { value: 'any', title: 'is any of' },
    { value: 'none', title: 'is none of' },
  ],
  list: [
    { value: 'any', title: 'include any of' },
    { value: 'all', title: 'include all of' },
    { value: 'none', title: 'include none of' },
  ],
  text: [
    { value: 'contains', title: 'contains' },
    { value: 'notContains', title: 'does not contain' },
  ],
  date: [
    { value: 'lastDays', title: 'in the last' },
    { value: 'onOrAfter', title: 'on or after' },
    { value: 'before', title: 'before' },
  ],
  near: [
    { value: 'within', title: 'is' },
    { value: 'notWithin', title: 'is not' },
  ],
}

let lastId = 0
const newId = () => `r${Date.now().toString(36)}-${++lastId}`

export const newCondition = (field: FieldInfo): Condition => ({
  kind: 'condition',
  id: newId(),
  field: field.key,
  operator: OPERATORS[field.kind][0]!.value,
  values: [],
})

export const newGroup = (match: RuleGroup['match'], rules: Rule[] = []): RuleGroup => ({
  kind: 'group',
  id: newId(),
  match,
  rules,
})

export function isComplete({ operator, values }: Condition): boolean {
  const value = values[0]?.trim() ?? ''
  switch (operator) {
    case 'lastDays':
      return Number(value) > 0
    case 'onOrAfter':
    case 'before':
      return /^\d{4}-\d{2}-\d{2}$/.test(value)
    case 'within':
    case 'notWithin':
      return parseNear(value) !== null
    default:
      return value !== ''
  }
}

/** Leaves out unfinished conditions and empty groups. Null when nothing is left. */
export function simplify(group: RuleGroup): RuleGroup | null {
  const rules = group.rules.flatMap((rule): Rule[] => {
    if (rule.kind === 'condition') return isComplete(rule) ? [rule] : []
    const inner = simplify(rule)
    return inner ? [inner] : []
  })
  return rules.length ? { ...group, rules } : null
}

/** Equal for queries that mean the same, whatever ids or unfinished rows they have. */
export const fingerprint = (group: RuleGroup): string =>
  JSON.stringify(simplify(group), (key, value: unknown) => (key === 'id' ? undefined : value))

/** Reads a query out in words, for the list of saved searches. */
export function describeRules(group: RuleGroup, fields: FieldInfo[]): string {
  const complete = simplify(group)
  if (!complete) return 'All reports'
  return complete.rules
    .map((rule) => {
      if (rule.kind === 'group') {
        const inner = describeRules(rule, fields)
        return rule.rules.length > 1 ? `(${inner})` : inner
      }
      return describeCondition(rule, fields)
    })
    .join(complete.match === 'all' ? ' and ' : ' or ')
}

/** "Priority is High" reads better than "Priority is any of High". */
const SINGLE_VALUE_VERBS: Partial<Record<FieldKind, Partial<Record<Operator, string>>>> = {
  choice: { any: 'is', none: 'is not' },
  list: { any: 'include', all: 'include', none: 'do not include' },
}

function describeCondition({ field: key, operator, values }: Condition, fields: FieldInfo[]) {
  const field = fields.find((f) => f.key === key)
  if (!field) return key
  const verb = OPERATORS[field.kind].find((o) => o.value === operator)?.title ?? operator
  const [first = ''] = values
  switch (field.kind) {
    case 'near': {
      const place = describeNear(first, field.places)
      return `${operator === 'within' ? '' : 'not '}${place.replace('Within', 'within')}`
    }
    case 'date':
      return `${field.label} ${verb} ${first}${operator === 'lastDays' ? ' days' : ''}`
    case 'text':
      return `${field.label} ${verb} “${first}”`
    default: {
      const names = values.map((v) => field.options.find((o) => o.value === v)?.label ?? v)
      const single = SINGLE_VALUE_VERBS[field.kind]?.[operator]
      return `${field.label} ${names.length === 1 && single ? single : verb} ${names.join(', ')}`
    }
  }
}

/** Starts a query from the filters used in the other layouts. */
export function rulesFromFilters(filters: Filters, fields: FieldInfo[]): RuleGroup {
  const operatorFor = (key: string, kind: FieldKind): Operator => {
    if (kind === 'near') return 'within'
    if (kind === 'date') return 'lastDays'
    return key === 'people' || key === 'keywords' ? 'all' : 'any'
  }
  return newGroup(
    'all',
    Object.entries(filters).flatMap(([key, values]) => {
      const field = fields.find((f) => f.key === key)
      if (!field || !values.length) return []
      const range = field.kind === 'date' ? parseDateRange(values[0]) : null
      if (range) {
        const dates: Condition[] = []
        if (range.start) {
          dates.push({ ...newCondition(field), operator: 'onOrAfter', values: [range.start] })
        }
        // The range includes its last day, and "before" does not.
        if (range.end) {
          dates.push({ ...newCondition(field), operator: 'before', values: [nextDay(range.end)] })
        }
        return dates
      }
      return [{ ...newCondition(field), operator: operatorFor(key, field.kind), values: [...values] }]
    }),
  )
}
