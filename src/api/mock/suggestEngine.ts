import type {
  Filters,
  NewsReport,
  SuggestedFilter,
  Suggestion,
  SuggestResponse,
} from '../types'
import {
  DEFAULT_RADIUS_KM,
  describeNear,
  formatNear,
  parseCoordinates,
  RADII_KM,
  type Coordinates,
} from '../near'
import { pruneFilters } from '../categories'
import { countResults, FACETS as ALL_FACETS, listPlaces } from './searchEngine'
import { normalizeWord, normalizeWords, splitWords } from './text'

/** Turns typed text into filters: "politics lond" offers Type: Politics and Location: London. */

/** Facets for one report type only work once that type is chosen, so they are not offered. */
const FACETS = ALL_FACETS.filter((def) => !def.onlyForType)

const MAX_SUGGESTIONS = 8
const MAX_PER_FACET = 3
const CONNECTORS = new Set(['a', 'about', 'and', 'by', 'for', 'from', 'in', 'near', 'of', 'the', 'with'])

/** Words `start` up to but not including `end` of the typed text. */
interface Span {
  start: number
  end: number
  /** All words of the label were typed in full. */
  exact: boolean
  /** The facet's own word was typed too, as in "priority high". */
  named: boolean
}

interface Candidate extends Span {
  filter: SuggestedFilter
}

/** The longest run of typed words that matches a run of words in the label. */
function findSpan(typed: string[], label: string, noun: string): Span | null {
  const target = normalizeWords(label)
  const last = typed.length - 1
  // Only the last word may be unfinished, because the user is still typing it.
  const same = (i: number, word: string | undefined) =>
    word !== undefined && (typed[i] === word || (i === last && word.startsWith(typed[i]!)))

  let best: Span | null = null
  for (let start = 0; start < typed.length; start++) {
    for (let offset = 0; offset < target.length; offset++) {
      let length = 0
      while (start + length < typed.length && same(start + length, target[offset + length])) length++
      if (length === 0 || (length === 1 && CONNECTORS.has(typed[start]!))) continue
      const exact =
        length === target.length && target.every((word, i) => typed[start + i] === word)
      if (!best || length > best.end - best.start || (exact && !best.exact)) {
        best = { start, end: start + length, exact, named: false }
      }
    }
  }

  if (!best) {
    // The facet's name alone, as in "priority", offers its values.
    const at = typed.indexOf(noun)
    return at >= 0 && noun !== 'near' ? { start: at, end: at + 1, exact: false, named: true } : null
  }
  if (typed[best.start - 1] === noun) return { ...best, start: best.start - 1, named: true }
  if (typed[best.end] === noun) return { ...best, end: best.end + 1, named: true }
  return best
}

function findCandidates(table: NewsReport[], typed: string[], filters: Filters): Candidate[] {
  const isApplied = (key: string, value: string) => filters[key]?.includes(value) ?? false
  const places = listPlaces(table)

  return FACETS.flatMap((def) => {
    const options =
      def.type === 'near'
        ? places.map((place) => {
            const value = formatNear({ ...place, km: DEFAULT_RADIUS_KM })
            return { value, label: describeNear(value, places), matchOn: place.name }
          })
        : def.options(table).map((option) => ({ ...option, matchOn: option.label }))

    return options.flatMap(({ value, label, matchOn }) => {
      const span = isApplied(def.key, value) ? null : findSpan(typed, matchOn, def.noun)
      return span
        ? [{ ...span, filter: { key: def.key, value, label, facetLabel: def.label } }]
        : []
    })
  })
}

/** Adds filters to the current ones. Facets that hold one value replace it. */
function mergeFilters(current: Filters, added: SuggestedFilter[]): Filters {
  const merged = { ...current }
  for (const { key, value } of added) {
    const holdsOne = FACETS.some((def) => def.key === key && def.type !== 'terms')
    merged[key] = holdsOne ? [value] : [...new Set([...(merged[key] ?? []), value])]
  }
  return pruneFilters(merged)
}

/** Reads the text left to right as several filters, where that is unambiguous. */
function pickCombination(candidates: Candidate[], wordCount: number): Candidate[] {
  const clear = candidates.filter((c) => {
    if (c.filter.key === 'near' && !c.named) return false
    if (c.exact) return true
    const rivals = candidates.filter(
      (o) => o.start === c.start && o.end === c.end && (o.filter.key !== 'near' || o.named),
    )
    return rivals.length === 1 && (c.end === wordCount || c.filter.key === 'people')
  })

  const chosen: Candidate[] = []
  let position = 0
  while (position < wordCount) {
    const next = clear
      .filter((c) => c.start === position)
      .sort((a, b) => b.end - a.end || Number(b.exact) - Number(a.exact))[0]
    if (next) chosen.push(next)
    position = next ? next.end : position + 1
  }
  return chosen
}

export function runSuggest(
  table: NewsReport[],
  text: string,
  filters: Filters,
): SuggestResponse {
  const suggest = (added: SuggestedFilter[], remainingText: string): Suggestion => ({
    filters: added,
    remainingText,
    count: countResults(table, remainingText, mergeFilters(filters, added)),
  })
  const respond = (suggestions: Suggestion[]): SuggestResponse => ({
    text,
    textCount: countResults(table, text, filters),
    suggestions: suggestions.filter((s) => s.count > 0),
  })

  const words = splitWords(text)
  if (!words.length) return respond(popularFilters(table, filters).map((f) => suggest([f], '')))

  const point = parseCoordinates(text)
  if (point) return respond(nearPoint(point).map((f) => suggest([f], '')))

  const typed = words.map(normalizeWord)
  const without = (spans: Span[]) =>
    words
      .filter((_, i) => !spans.some((s) => i >= s.start && i < s.end))
      .filter((word) => !CONNECTORS.has(normalizeWord(word)))
      .join(' ')

  const places = listPlaces(table)
  const candidates = findCandidates(table, typed, filters)
  const combination = pickCombination(candidates, words.length)
  const combined =
    combination.length > 1 ? [suggest(combination.map((c) => c.filter), without(combination))] : []

  // A distance is only worth offering unasked if it finds more than the place itself.
  const isUnasked = (c: Candidate) => c.filter.key === 'near' && !c.named
  const addsNothing = (c: Candidate, count: number) =>
    isUnasked(c) &&
    places.some(
      ({ name, ...point }) =>
        c.filter.value === formatNear({ ...point, km: DEFAULT_RADIUS_KM }) &&
        count <=
          countResults(table, without([c]), {
            ...filters,
            location: [name],
          }),
    )

  const perFacet = new Map<string, number>()
  const singles = candidates
    // Alone, these would leave the other filter's words behind as plain text.
    .filter((c) => combination.length < 2 || !combination.includes(c))
    .map((candidate) => ({ candidate, suggestion: suggest([candidate.filter], without([candidate])) }))
    .filter(({ candidate, suggestion: { count } }) => count > 0 && !addsNothing(candidate, count))
    .sort(
      (a, b) =>
        Number(b.candidate.exact) - Number(a.candidate.exact) ||
        b.candidate.end - b.candidate.start - (a.candidate.end - a.candidate.start) ||
        Number(isUnasked(a.candidate)) - Number(isUnasked(b.candidate)) ||
        b.suggestion.count - a.suggestion.count,
    )
    .filter(({ candidate }) => {
      const used = perFacet.get(candidate.filter.key) ?? 0
      perFacet.set(candidate.filter.key, used + 1)
      return used < MAX_PER_FACET
    })
    .map(({ suggestion }) => suggestion)

  return respond([...combined, ...singles].slice(0, MAX_SUGGESTIONS))
}

function nearPoint(point: Coordinates): SuggestedFilter[] {
  return RADII_KM.map((km) => {
    const value = formatNear({ ...point, km })
    return { key: 'near', value, label: describeNear(value, []), facetLabel: 'Distance' }
  })
}

/** Shown before anything is typed, as examples of what the box understands. */
function popularFilters(table: NewsReport[], filters: Filters): SuggestedFilter[] {
  return FACETS.filter(
    (def) =>
      ['type', 'location', 'priority', 'published', 'people'].includes(def.key) &&
      !filters[def.key]?.length,
  ).flatMap((def) =>
    def
      .options(table)
      .slice(0, def.key === 'type' || def.key === 'location' ? 2 : 1)
      .map((option) => ({ key: def.key, ...option, facetLabel: def.label })),
  )
}
