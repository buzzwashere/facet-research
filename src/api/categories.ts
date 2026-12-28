import type { Filters } from './types'

export interface CategoryFacet {
  key: string
  label: string
  /** The only report type that has this detail. */
  type: string
}

/** Facets that appear once a single report type is chosen. */
export const CATEGORY_FACETS: CategoryFacet[] = [
  { key: 'policyArea', label: 'Policy area', type: 'Politics' },
  { key: 'governmentLevel', label: 'Government level', type: 'Politics' },
  { key: 'sport', label: 'Sport', type: 'Sports' },
  { key: 'artForm', label: 'Art form', type: 'Arts' },
  { key: 'industry', label: 'Industry', type: 'Business' },
  { key: 'field', label: 'Field', type: 'Science' },
  { key: 'healthTopic', label: 'Health topic', type: 'Health' },
  { key: 'hazard', label: 'Hazard', type: 'Weather' },
  { key: 'alertLevel', label: 'Alert level', type: 'Weather' },
]

/**
 * Drops empty filters, and those that do not fit the chosen report type. For
 * example, Sport goes away when Sports is no longer the only type.
 */
export function pruneFilters(filters: Filters): Filters {
  const types = filters.type ?? []
  return Object.fromEntries(
    Object.entries(filters).filter(([key, values]) => {
      const category = CATEGORY_FACETS.find((f) => f.key === key)
      const fits = !category || (types.length === 1 && types[0] === category.type)
      return values.length > 0 && fits
    }),
  )
}

/** The theme color for a report type. See plugins/vuetify.ts. */
export const typeColor = (type: string) => `type-${type.toLowerCase()}`

export const TYPE_ICONS: Record<string, string> = {
  Politics: 'mdi-bank-outline',
  Sports: 'mdi-soccer',
  Arts: 'mdi-palette-outline',
  Business: 'mdi-briefcase-outline',
  Science: 'mdi-flask-outline',
  Health: 'mdi-heart-pulse',
  Weather: 'mdi-weather-lightning-rainy',
}
