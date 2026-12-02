const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')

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
export const tokenStore = {
  get: () => accessToken,
  set: (value: string | null) => { accessToken = value },
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown; auth?: boolean }
type ApiEnvelope<T> = { success: true; data: T; meta?: Record<string, unknown> }

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> {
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
    if (response.status === 204) return { success: true, data: undefined as T }
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || payload.success === false) {
      throw new ApiError(response.status, payload.error ?? payload, 'Une erreur est survenue.')
    }
    return payload as ApiEnvelope<T>
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') throw new Error('La requête a expiré.')
    throw new Error('Impossible de joindre FlexEdu. Vérifiez votre connexion.')
  } finally {
    window.clearTimeout(timeout)
  }
}