/**
 * typed fetch wrapper for the PostgREST api (api.apflora.ch/postgrest,
 * see backend-dev/docker-compose.yml). Replaces Apollo as transport for
 * migrated modules — TanStack Query stays the orchestration layer.
 * Pattern proven in ae3 (src/modules/api.js) and vermehrung
 * (src/utils/apiClient.ts).
 */
import { jwtDecode } from 'jwt-decode'

import { camelToSnake } from './camelToSnake.ts'
import { tables } from './tables.ts'
import { store, userTokenAtom, removeUserAtom } from '../store/index.ts'

export const postgrestUri = () => {
  // check localhost BEFORE electron:
  // embedded browsers (electron host, IDE previews) would otherwise
  // silently talk to the production api while developing locally
  const hostnameWithoutWww = window.location.hostname.replace('www.', '')
  const isLocalhost = hostnameWithoutWww === 'localhost'

  return isLocalhost ?
      'http://localhost:3000'
    : 'https://api.apflora.ch/postgrest'
}

/** error with the PostgREST error body attached (code like "28P01") */
export class ApiError extends Error {
  code?: string | undefined
  status?: number | undefined
  details?: unknown | undefined
}

export const isTokenExpired = (token: string | null) => {
  if (!token) return false
  try {
    const { exp } = jwtDecode<{ exp: number }>(token)
    return exp <= Date.now() / 1000
  } catch {
    // malformed token
    return true
  }
}

/**
 * A dead session is logged out: the Anmeldung dialog opens instead of the
 * app silently browsing on cached data until a refetch fails. Guarded by
 * "a token exists" so the anonymous login flow is never logged out.
 */
const logoutDeadSession = () => {
  if (store.get(userTokenAtom)) store.set(removeUserAtom)
}

const authHeaders = (allowAnonymous = false) => {
  const headers = new Headers()
  const token = store.get(userTokenAtom)
  if (token && !isTokenExpired(token)) {
    headers.set('authorization', `Bearer ${token}`)
    return headers
  }
  if (token) logoutDeadSession()
  // Sibling requests may already see a null token after the first logs out.
  if (!allowAnonymous) {
    const error = new ApiError('Bitte melden Sie sich an.')
    error.status = 401
    throw error
  }
  return headers
}

/** 401 with a session = the server rejected the token (rotation, clock
 * skew, tampering) — that session is dead too */
const throwOrLogoutOnUnauthorized = async (res: Response) => {
  if (res.status === 401) logoutDeadSession()
  throw await buildError(res)
}

const buildError = async (res: Response): Promise<ApiError> => {
  const body = (await res.json().catch(() => null)) as {
    message?: string
    code?: string
    details?: unknown
  } | null
  const error = new ApiError(body?.message ?? res.statusText)
  error.code = body?.code
  error.status = res.status
  error.details = body?.details
  return error
}

export interface ApiFetchOptions {
  method?: string
  headers?: Record<string, string>
  body?: string
  allowAnonymous?: boolean
}

/**
 * fetch wrapper for the PostgREST api.
 * Throws ApiError with .code and .status from the PostgREST error body
 * on failure. Returns parsed JSON or null (mutations answer 204/201 with
 * an empty body when RLS hides the affected rows).
 */
export const apiFetch = async <T = unknown>(
  path: string,
  { allowAnonymous, ...options }: ApiFetchOptions = {},
): Promise<T | null> => {
  const headers = authHeaders(allowAnonymous)
  const method = options.method?.toUpperCase() ?? 'GET'
  // mutations return no body by default: rls often hides the affected
  // rows, and an empty 2xx body would fail JSON parsing.
  // rpc calls (like login) DO return a body, so they are excluded
  if (method !== 'GET' && !path.startsWith('/rpc/')) {
    headers.set('Prefer', 'return=minimal')
  }
  Object.entries(options.headers ?? {}).forEach(([k, v]) => headers.set(k, v))
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(`${postgrestUri()}${path}`, {
    ...options,
    headers,
  })
  if (!res.ok) throw await throwOrLogoutOnUnauthorized(res)
  const text = await res.text()
  return text ? (JSON.parse(text) as T) : null
}

// insert one row or many; a JSON array body is also PostgREST's bulk syntax
export const apiInsert = <T>(table: string, rows: T | T[]) =>
  apiFetch(`/${table}`, {
    method: 'POST',
    body: JSON.stringify(Array.isArray(rows) ? rows : [rows]),
  })

// update rows by primary key (RLS decides which rows are actually affected)
export const apiUpdate = (table: string, id: string, patch: object) =>
  apiFetch(`/${table}?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })

export const apiDelete = (table: string, id: string) =>
  apiFetch(`/${table}?id=eq.${id}`, { method: 'DELETE' })

/**
 * PATCH a row by primary key, taking the legacy mutation-variables shape
 * ({ id, changedBy, ...camelCaseFields }) that the forms build today.
 * Transitional helper for the PostgREST migration — new code should call
 * apiUpdate directly with snake_case keys.
 */
export const apiUpdateByVariables = (
  appTable: string,
  variables: { id?: string | undefined; changedBy?: string | null } & Record<
    string,
    unknown
  >,
) => {
  const { id, changedBy, ...patch } = variables
  if (!id) throw new Error(`apiUpdateByVariables: ${appTable} has no id`)
  const dbTable = tables.find((t) => t.table === appTable)?.dbTable ?? appTable
  const body = Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [camelToSnake(k), v]),
  )
  // only tables with a changed_by column may receive it
  if (changedBy != null) body.changed_by = changedBy
  return apiUpdate(dbTable, id, body)
}

// call a db function through PostgREST
export const rpc = <T = unknown>(
  fn: string,
  args?: Record<string, unknown>,
  options: ApiFetchOptions = {},
) =>
  apiFetch<T>(`/rpc/${fn}`, {
    ...options,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    body: JSON.stringify(args ?? {}),
  })

// total row count of a (filtered) resource, via Prefer: count=exact
export const apiCount = async (path: string): Promise<number> => {
  const headers = authHeaders()
  headers.set('Prefer', 'count=exact')
  const res = await fetch(
    `${postgrestUri()}${path}${path.includes('?') ? '&' : '?'}limit=0`,
    { headers },
  )
  if (!res.ok) throw await throwOrLogoutOnUnauthorized(res)
  // e.g. "*/423"
  const range = res.headers.get('content-range') ?? '*/0'
  return parseInt(range.split('/')[1] ?? '0', 10) || 0
}

/**
 * total row count of a query_<table> RPC with a cascade filter — the filter
 * jsonb cannot be expressed as URL params, so the count comes from the
 * content-range header of the RPC call itself (p_limit stays unset: an
 * internal limit would cap the count too)
 */
export const rpcCount = async (
  fn: string,
  body: Record<string, unknown>,
): Promise<number> => {
  const headers = authHeaders()
  headers.set('Prefer', 'count=exact')
  headers.set('Content-Type', 'application/json')
  const res = await fetch(`${postgrestUri()}/rpc/${fn}?select=id`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!res.ok) throw await throwOrLogoutOnUnauthorized(res)
  const range = res.headers.get('content-range') ?? '*/0'
  return parseInt(range.split('/')[1] ?? '0', 10) || 0
}
