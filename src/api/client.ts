import { handleMockRequest } from './mock/server'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

const baseUrl = import.meta.env.VITE_API_BASE_URL

export interface RequestOptions {
  params?: URLSearchParams
  /** Sent as JSON. */
  body?: unknown
  signal?: AbortSignal
}

/**
 * Sends a JSON request. With VITE_API_BASE_URL set, this calls a real server.
 * Without it, the same request goes to the in-browser mock, which also answers
 * with a `Response`, so callers cannot tell the two apart.
 */
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  { params, body, signal }: RequestOptions = {},
): Promise<T> {
  const url = params?.size ? `${path}?${params}` : path
  const init: RequestInit = {
    method,
    signal,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }
  const response = await (baseUrl ? fetch(baseUrl + url, init) : handleMockRequest(url, init))

  if (!response.ok) throw new ApiError(response.status)
  return (response.status === 204 ? undefined : await response.json()) as T
}
