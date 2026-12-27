import type { Condition, RuleGroup, SavedSearch } from '../rules'

/** The saved searches "table". Kept in localStorage so it survives a reload. */

const STORAGE_KEY = 'facet-research.saved-searches'

const condition = (
  id: string,
  field: string,
  operator: Condition['operator'],
  values: string[],
): Condition => ({ kind: 'condition', id, field, operator, values })

const group = (id: string, match: RuleGroup['match'], rules: RuleGroup['rules']): RuleGroup => ({
  kind: 'group',
  id,
  match,
  rules,
})

/** Two examples to start with. */
export const EXAMPLES: SavedSearch[] = [
  {
    id: 'example-1',
    name: 'High priority around London',
    rules: group('e1', 'all', [
      condition('e1a', 'priority', 'any', ['high']),
      condition('e1b', 'near', 'within', ['51.51,-0.13,500']),
    ]),
  },
  {
    id: 'example-2',
    name: 'Recent storms, floods, and wildfires',
    rules: group('e2', 'all', [
      condition('e2a', 'published', 'lastDays', ['30']),
      group('e2b', 'any', [
        condition('e2c', 'keywords', 'any', ['storm', 'flood']),
        condition('e2d', 'hazard', 'any', ['Wildfire']),
      ]),
    ]),
  },
]

function read(): SavedSearch[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return Array.isArray(stored) ? (stored as SavedSearch[]) : EXAMPLES
  } catch {
    return EXAMPLES
  }
}

const write = (searches: SavedSearch[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(searches))

export const listSaved = read

export function createSaved(search: Omit<SavedSearch, 'id'>): SavedSearch {
  const created = { ...search, id: crypto.randomUUID() }
  write([...read(), created])
  return created
}

/** Null when there is no such search. */
export function updateSaved(id: string, search: Omit<SavedSearch, 'id'>): SavedSearch | null {
  const searches = read()
  if (!searches.some((s) => s.id === id)) return null
  const updated = { ...search, id }
  write(searches.map((s) => (s.id === id ? updated : s)))
  return updated
}

export function deleteSaved(id: string): boolean {
  const searches = read()
  write(searches.filter((s) => s.id !== id))
  return searches.some((s) => s.id === id)
}
