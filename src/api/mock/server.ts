import type { SavedSearch } from '../rules'
import type { NewsReport } from '../types'
import { fromQuery } from '../searchParams'
import { listFields, runQuery, type QueryRequest } from './queryEngine'
import { createSaved, deleteSaved, listSaved, updateSaved } from './savedSearches'
import { runSearch } from './searchEngine'
import { runSuggest } from './suggestEngine'

/** Stands in for the backend: routing, latency, and the "database" read. */

const SEARCH_LATENCY_MS = [200, 500] as const
const QUICK_LATENCY_MS = [60, 150] as const

let table: Promise<NewsReport[]> | undefined

function loadTable(): Promise<NewsReport[]> {
  table ??= fetch(`${import.meta.env.BASE_URL}data/reports.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load sample data (${r.status})`)
      return r.json() as Promise<NewsReport[]>
    })
    .catch((error: unknown) => {
      table = undefined // let a retry load it again
      throw error
    })
  return table
}

function delay([min, max]: readonly [number, number], signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    const timer = setTimeout(
      () => {
        signal?.removeEventListener('abort', onAbort)
        resolve()
      },
      min + Math.random() * (max - min),
    )
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
const notFound = () => json({ message: 'Not found' }, 404)

const clampPageSize = (size: number) => Math.min(100, Math.max(0, size || 0))

async function route(method: string, url: URL, body: unknown): Promise<Response> {
  const { pathname, searchParams } = url
  const request = fromQuery(
    Object.fromEntries(
      [...new Set(searchParams.keys())].map((key) => [key, searchParams.getAll(key)]),
    ),
  )
  const savedId = /^\/api\/saved-searches\/([^/]+)$/.exec(pathname)?.[1]

  if (savedId) {
    const id = decodeURIComponent(savedId)
    if (method === 'PUT') {
      const updated = updateSaved(id, body as Omit<SavedSearch, 'id'>)
      return updated ? json(updated) : notFound()
    }
    if (method === 'DELETE') return deleteSaved(id) ? new Response(null, { status: 204 }) : notFound()
    return notFound()
  }

  switch (`${method} ${pathname}`) {
    case 'GET /api/reports': {
      const pageSize = clampPageSize(Number(searchParams.get('pageSize') ?? 20))
      return json(runSearch(await loadTable(), request, pageSize))
    }
    case 'GET /api/reports/suggest':
      return json(runSuggest(await loadTable(), request.q, request.filters))
    case 'GET /api/reports/fields':
      return json(listFields(await loadTable()))
    case 'POST /api/reports/query': {
      const query = body as QueryRequest
      const pageSize = clampPageSize(query.pageSize)
      return json(runQuery(await loadTable(), { ...query, pageSize }))
    }
    case 'GET /api/saved-searches':
      return json(listSaved())
    case 'POST /api/saved-searches':
      return json(createSaved(body as Omit<SavedSearch, 'id'>), 201)
    default:
      return notFound()
  }
}

export async function handleMockRequest(path: string, init: RequestInit): Promise<Response> {
  const url = new URL(path, 'http://mock.local')
  const isSearch = ['/api/reports', '/api/reports/query'].includes(url.pathname)
  await delay(isSearch ? SEARCH_LATENCY_MS : QUICK_LATENCY_MS, init.signal)
  try {
    const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined
    return await route(init.method ?? 'GET', url, body)
  } catch (error) {
    console.error('[mock api]', error)
    return json({ message: 'Internal server error' }, 500)
  }
}
