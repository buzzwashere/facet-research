import { describe, expect, it } from 'vitest'
import json from '../public/data/reports.json'
import { runSearch } from '../src/api/mock/searchEngine'
import { runSuggest } from '../src/api/mock/suggestEngine'
import type { Filters, NewsReport, Suggestion } from '../src/api/types'

const data = json as unknown as NewsReport[]
const suggest = (text: string, filters: Filters = {}) => runSuggest(data, text, filters).suggestions
const names = (s: Suggestion | undefined) => s?.filters.map((f) => `${f.key}=${f.value}`)
const has = (list: Suggestion[], name: string) => list.some((s) => names(s)?.join() === name)

describe('runSuggest', () => {
  it('completes an unfinished word', () => {
    expect(has(suggest('lond'), 'location=London')).toBe(true)
  })

  it('reads several filters from one phrase', () => {
    const [first] = suggest('politics in london')
    expect(names(first)).toEqual(['type=Politics', 'location=London'])
    expect(first?.remainingText).toBe('')
  })

  it('keeps words that are not filters as text', () => {
    const match = suggest('london expected').find((s) => names(s)?.join() === 'location=London')
    expect(match?.remainingText).toBe('expected')
  })

  it('understands the facet name on either side of a value', () => {
    for (const text of ['high priority', 'priority high']) {
      const match = suggest(text).find((s) => names(s)?.join() === 'priority=high')
      expect(match?.remainingText).toBe('')
    }
  })

  it('finds names with several words, by any part, without accents', () => {
    expect(has(suggest('new yo'), 'location=New York')).toBe(true)
    expect(has(suggest('ellingsworth'), 'people=Mara Ellingsworth')).toBe(true)
    expect(has(suggest('sao paulo'), 'location=São Paulo')).toBe(true)
  })

  it('offers a distance for a place and for coordinates', () => {
    expect(names(suggest('politics near london')[0])).toEqual([
      'type=Politics',
      'near=51.51,-0.13,250',
    ])
    const points = suggest('51.5, -0.12')
    expect(points.length).toBeGreaterThan(0)
    expect(points.every((s) => s.filters[0]?.key === 'near')).toBe(true)
  })

  it('shows the total the user gets after choosing', () => {
    const applied = { priority: ['high', 'medium'] }
    for (const text of ['lond', 'politics london', 'storm', 'mara', '']) {
      const suggestions = suggest(text, applied)
      expect(suggestions.length).toBeGreaterThan(0)
      for (const { filters, remainingText, count } of suggestions) {
        const next: Filters = { ...applied }
        for (const { key, value } of filters) next[key] = [...(next[key] ?? []), value]
        const request = { q: remainingText, filters: next, sort: 'newest', page: 1 } as const
        expect(runSearch(data, request, 0).total).toBe(count)
      }
    }
  })

  it('leaves out filters that are already applied', () => {
    expect(has(suggest('london', { location: ['London'] }), 'location=London')).toBe(false)
  })

  it('returns no filters for unknown words', () => {
    expect(runSuggest(data, 'zzzz', {})).toEqual({ text: 'zzzz', textCount: 0, suggestions: [] })
  })
})
