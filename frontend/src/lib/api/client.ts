const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')
const REFRESH_KEY = 'flexedu.refresh.v1'

export type ApiErrorShape = { code?: string; message?: string; request_id?: string; details?: unknown }
export class ApiError extends Error {
  status: number
  code?: string
  requestId?: string
  details?: unknown
  constructor(status: number, payload: ApiErrorShape, fallback: string) {
    super(payload.message || fallback)
    this.name = 'ApiError'
    this.status = status
    this.code = payload.code
    this.requestId = payload.request_id
    this.details = payload.details
  }
}

let accessToken: string | null = null
let refreshInFlight: Promise<boolean> | null = null
export const tokenStore = {
  get: () => accessToken,
  set: (value: string | null) => { accessToken = value },
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setRefresh: (value: string | null) => value ? localStorage.setItem(REFRESH_KEY, value) : localStorage.removeItem(REFRESH_KEY),
  clear: () => { accessToken = null; localStorage.removeItem(REFRESH_KEY) },
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown; auth?: boolean; retryAuth?: boolean }
type ApiEnvelope<T> = { success: true; data: T; meta?: Record<string, unknown> }

async function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    const refreshToken = tokenStore.getRefresh()
    if (!refreshToken) return false
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || payload.success !== true) { tokenStore.clear(); return false }
      tokenStore.set(payload.data.access_token)
      tokenStore.setRefresh(payload.data.refresh_token)
      return true
    } catch { tokenStore.clear(); return false }
  })().finally(() => { refreshInFlight = null })
  return refreshInFlight
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const execute = async (retry = false): Promise<ApiEnvelope<T>> => {
    const headers = new Headers(options.headers)
    headers.set('Accept', 'application/json')
    if (options.body !== undefined) headers.set('Content-Type', 'application/json')
    if (options.auth !== false && tokenStore.get()) headers.set('Authorization', `Bearer ${tokenStore.get()}`)
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await fetch(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`, {
        ...options,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal ?? controller.signal,
        credentials: import.meta.env.VITE_AUTH_MODE === 'cookie' ? 'include' : 'same-origin',
      })
      if (response.status === 401 && options.auth !== false && options.retryAuth !== false && !retry) {
        if (await refreshAccessToken()) return execute(true)
        tokenStore.clear()
        window.dispatchEvent(new CustomEvent('flexedu:session-expired', { detail: { code: 'SESSION_EXPIRED', message: 'Votre session a expiré. Reconnectez-vous.' } }))
      }
      if (response.status === 204) return { success: true, data: undefined as T }
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || payload.success === false) {
        const errorPayload = payload.error ?? payload
        const apiError = new ApiError(response.status, { ...errorPayload, request_id: errorPayload.request_id ?? payload.request_id }, 'Une erreur est survenue.')
        if (apiError.code === 'ACCOUNT_DISABLED' || apiError.code === 'SESSION_REVOKED') {
          tokenStore.clear()
          window.dispatchEvent(new CustomEvent('flexedu:session-expired', { detail: { code: apiError.code, message: apiError.message } }))
        }
        throw apiError
      }
      return payload as ApiEnvelope<T>
    } catch (error) {
      if (error instanceof ApiError) throw error
      if (error instanceof DOMException && error.name === 'AbortError') throw new Error('La requête a expiré.')
      throw new Error('Impossible de joindre FlexEdu. Vérifiez votre connexion.')
    } finally { window.clearTimeout(timeout) }
  }
  return execute()
}