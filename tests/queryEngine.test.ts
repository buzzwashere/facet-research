import { describe, expect, it } from 'vitest'
import json from '../public/data/reports.json'
import { listFields, runQuery } from '../src/api/mock/queryEngine'
import { EXAMPLES } from '../src/api/mock/savedSearches'
import { runSearch } from '../src/api/mock/searchEngine'
import {
  describeRules,
  fingerprint,
  newGroup,
  rulesFromFilters,
  type Condition,
  type Rule,
  type RuleGroup,
} from '../src/api/rules'
import type { Filters, NewsReport } from '../src/api/types'

const data = json as unknown as NewsReport[]
const fields = listFields(data)

let id = 0
const when = (field: string, operator: Condition['operator'], ...values: string[]): Rule => ({
  kind: 'condition',
  id: String(++id),
  field,
  operator,
  values,
})
const run = (rules: RuleGroup | null) =>
  runQuery(data, { rules, sort: 'newest', page: 1, pageSize: data.length })

function expectReports(rules: RuleGroup, keep: (item: NewsReport) => boolean) {
  const expected = data.filter(keep).map((i) => i.id)
  expect(expected.length).toBeGreaterThan(0)
  expect(expected.length).toBeLessThan(data.length)
  expect(run(rules).items.map((i) => i.id).sort()).toEqual(expected.sort())
}

describe('runQuery', () => {
  it('combines an outer "all" with an inner "any"', () => {
    expectReports(
      newGroup('all', [
        when('priority', 'any', 'high', 'medium'),
        newGroup('any', [when('type', 'any', 'Weather'), when('keywords', 'any', 'hospital')]),
      ]),
      (d) => d.priority !== 'low' && (d.type === 'Weather' || d.keywords.includes('hospital')),
    )
  })

  it('supports "all of" and "none of" for lists', () => {
    expectReports(
      newGroup('all', [when('keywords', 'all', 'hospital', 'patients'), when('keywords', 'none', 'nurses')]),
      ({ keywords: k }) => k.includes('hospital') && k.includes('patients') && !k.includes('nurses'),
    )
  })

  it('searches text without regard to case or accents', () => {
    expectReports(newGroup('all', [when('title', 'contains', 'SAO paulo')]), (d) =>
      d.title.includes('São Paulo'),
    )
    expectReports(newGroup('all', [when('title', 'notContains', 'london')]), (d) =>
      !d.title.includes('London'),
    )
  })

  it('splits reports by date with none missed or counted twice', () => {
    const day = '2026-12-01'
    const after = run(newGroup('all', [when('published', 'onOrAfter', day)])).total
    const before = run(newGroup('all', [when('published', 'before', day)])).total
    expect(after).toBe(data.filter((d) => d.publishedAt.slice(0, 10) >= day).length)
    expect(after + before).toBe(data.length)
  })

  it('splits reports by distance', () => {
    const inside = run(newGroup('all', [when('near', 'within', '51.51,-0.13,500')])).total
    const outside = run(newGroup('all', [when('near', 'notWithin', '51.51,-0.13,500')])).total
    expect(inside).toBeGreaterThan(0)
    expect(inside + outside).toBe(data.length)
  })

  it('finds every report without rules', () => {
    expect(run(null).total).toBe(data.length)
  })

  it('ignores unfinished conditions, also in an "any" group', () => {
    const finished = when('type', 'any', 'Arts')
    const total = run(newGroup('any', [finished])).total
    const withUnfinished = newGroup('any', [finished, when('people', 'any'), newGroup('all')])
    expect(run(withUnfinished).total).toBe(total)
    expect(run(newGroup('all', [when('title', 'contains', ' ')])).total).toBe(data.length)
  })

  it('gives the same results as the filters it starts from', () => {
    const filters: Filters = {
      type: ['Sports', 'Health'],
      people: ['Mara Ellingsworth'],
      published: ['30'],
      near: ['51.51,-0.13,1000'],
    }
    const request = { q: '', filters, sort: 'newest', page: 1 } as const
    const fromFilters = runSearch(data, request, data.length)
    expect(fromFilters.total).toBeGreaterThan(0)
    expect(run(rulesFromFilters(filters, fields)).items).toEqual(fromFilters.items)
  })

  it.each(['2026-12-01..2026-12-15', '2026-12-01..', '..2026-12-15'])(
    'keeps the custom dates %s',
    (value) => {
      const filters: Filters = { published: [value] }
      const request = { q: '', filters, sort: 'newest', page: 1 } as const
      const expected = runSearch(data, request, data.length).items
      expect(expected.length).toBeGreaterThan(0)
      expect(run(rulesFromFilters(filters, fields)).items).toEqual(expected)
    },
  )

  it('has examples that find something', () => {
    for (const { rules } of EXAMPLES) expect(run(rules).total).toBeGreaterThan(0)
  })
})

describe('rules', () => {
  it('reads a query out in words', () => {
    expect(EXAMPLES.map((e) => describeRules(e.rules, fields))).toEqual([
      'Priority is High and within 500 km of London',
      'Published in the last 30 days and (Keywords include any of storm, flood or Hazard is Wildfire)',
    ])
  })

  it('compares queries by meaning', () => {
    const a = newGroup('all', [when('type', 'any', 'Arts')])
    const b = newGroup('all', [when('type', 'any', 'Arts'), when('title', 'contains')])
    const c = newGroup('all', [when('type', 'none', 'Arts')])
    expect(fingerprint(a)).toBe(fingerprint(b))
    expect(fingerprint(a)).not.toBe(fingerprint(c))
  })
})
