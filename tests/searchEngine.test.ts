import { describe, expect, it } from 'vitest'
import json from '../public/data/reports.json'
import { distanceKm, parseCoordinates, parseNear } from '../src/api/near'
import { runSearch } from '../src/api/mock/searchEngine'
import { fromQuery, toQuery } from '../src/api/searchParams'
import type { Filters, NewsReport, SearchRequest } from '../src/api/types'

const data = json as unknown as NewsReport[]

const request = (filters: Filters = {}, rest: Partial<SearchRequest> = {}): SearchRequest => ({
  q: '',
  filters,
  sort: 'newest',
  page: 1,
  ...rest,
})
const search = (filters?: Filters, rest?: Partial<SearchRequest>, pageSize = data.length) =>
  runSearch(data, request(filters, rest), pageSize)

function expectReports(filters: Filters, keep: (item: NewsReport) => boolean) {
  const expected = data.filter(keep).map((i) => i.id)
  expect(expected.length).toBeGreaterThan(0)
  expect(
    search(filters)
      .items.map((i) => i.id)
      .sort(),
  ).toEqual(expected.sort())
}

function counts(result: ReturnType<typeof search>, key: string): Record<string, number> {
  const facet = result.facets.find((f) => f.key === key)
  if (!facet || facet.type === 'near') throw new Error(`no counts for ${key}`)
  return Object.fromEntries(facet.options.map((o) => [o.value, o.count]))
}

describe('runSearch', () => {
  it('ORs values within a facet and ANDs across facets', () => {
    expectReports(
      { location: ['London', 'Paris'], type: ['Politics'] },
      (d) => ['London', 'Paris'].includes(d.location.name ?? '') && d.type === 'Politics',
    )
  })

  it('ANDs people and keywords', () => {
    const wanted = ['hospital', 'patients']
    expectReports({ keywords: wanted }, (d) => wanted.every((k) => d.keywords.includes(k)))
  })

  it('finds reports near a point, including those without a place name', () => {
    const london = { lat: 51.51, lon: -0.13 }
    expectReports({ near: ['51.51,-0.13,500'] }, (d) => distanceKm(london, d.location) <= 500)
    expect(search({ near: ['51.51,-0.13,500'] }).items.some((i) => !i.location.name)).toBe(true)
  })

  it('filters by age', () => {
    const newest = Math.max(...data.map((d) => Date.parse(d.publishedAt)))
    expectReports({ published: ['7'] }, (d) => newest - Date.parse(d.publishedAt) <= 7 * 864e5)
  })

  it('matches the start of words, not the middle', () => {
    expect(search({}, { q: 'elect' }).total).toBeGreaterThan(0)
    expect(search({}, { q: 'lection' }).total).toBe(0)
  })

  it('keeps the counts of other cities when one is selected', () => {
    expect(counts(search({ location: ['London'] }), 'location')).toEqual(
      counts(search(), 'location'),
    )
  })

  it.each([
    ['location', 'London'],
    ['keywords', 'vote'],
    ['published', '30'],
  ])('shows a %s count equal to the total after choosing it', (key, value) => {
    const after = search({ type: ['Politics'], [key]: [value] })
    expect(after.total).toBeGreaterThan(0)
    expect(counts(search({ type: ['Politics'] }), key)[value]).toBe(after.total)
  })

  it('returns counts but no items for a page size of 0', () => {
    const result = search({}, {}, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(data.length)
  })

  it('clamps a page past the end', () => {
    const result = search({}, { page: 999 }, 12)
    expect(result.page).toBe(Math.ceil(data.length / 12))
    expect(result.items.length).toBeGreaterThan(0)
  })
})

describe('coordinates', () => {
  it('measures London to Paris', () => {
    const km = distanceKm({ lat: 51.51, lon: -0.13 }, { lat: 48.86, lon: 2.35 })
    expect(km).toBeGreaterThan(335)
    expect(km).toBeLessThan(350)
  })

  it('rejects values that are not valid', () => {
    expect(parseCoordinates('95, 10')).toBeNull()
    expect(parseCoordinates('london')).toBeNull()
    expect(parseNear('51.5,,100')).toBeNull()
    expect(parseNear('51.5,-0.12,100')).toEqual({ lat: 51.5, lon: -0.12, km: 100 })
  })
})

describe('query string', () => {
  it('survives a round trip', () => {
    const original = request(
      { location: ['London', 'Paris'], near: ['51.5,-0.12,100'] },
      { q: 'storm', sort: 'priority', page: 2 },
    )
    expect(fromQuery(toQuery(original))).toEqual(original)
  })

  it('ignores junk', () => {
    expect(fromQuery({ sort: 'nope', page: '-3', other: 'x', type: '' })).toEqual(request())
  })
})

describe('filters for one report type', () => {
  const keys = (filters: Filters) => search(filters, {}, 0).facets.map((f) => f.key)

  it('appear only while that type is the only one chosen', () => {
    expect(keys({ type: ['Sports'] })).toContain('sport')
    expect(keys({ type: ['Sports'] })).not.toContain('artForm')
    expect(keys({ type: ['Sports', 'Arts'] })).not.toContain('sport')
    expect(keys({})).not.toContain('sport')
  })

  it('narrow the results and still let the user switch type', () => {
    const filters = { type: ['Sports'], sport: ['Football'] }
    expectReports(filters, (d) => d.details.sport === 'Football')
    expect(counts(search(filters), 'type').Arts).toBe(search({ type: ['Arts'] }).total)
  })

  it('are dropped from the URL when the type does not fit', () => {
    expect(fromQuery({ type: 'Arts', sport: 'Football' }).filters).toEqual({ type: ['Arts'] })
  })
})
