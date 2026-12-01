const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status ?? 0
    this.code = options.code ?? 'UNKNOWN_ERROR'
    this.details = options.details ?? null
    this.requestId = options.requestId ?? null
  }
}

export const getAccessToken = () => localStorage.getItem('forma_access_token')
export const saveAccessToken = (token) => {
  if (token) localStorage.setItem('forma_access_token', token)
}
export const clearAccessToken = () => localStorage.removeItem('forma_access_token')

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  // Le jeton est ajouté automatiquement aux appels authentifiés.
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(
      'Impossible de joindre le serveur. Vérifiez que votre API est démarrée.',
      { code: 'NETWORK_ERROR' },
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.success === false) {
    throw new ApiError(payload?.error?.message || 'Une erreur est survenue.', {
      status: response.status,
      code: payload?.error?.code,
      details: payload?.error?.details,
      requestId: payload?.request_id,
    })
  }

  return payload
}

export const authApi = {
  login: (data) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
}

function queryString(params) {
  const query = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) {
      query.set(key, value)
    }
  })
  return query.size ? `?${query}` : ''
}

export const coursesApi = {
  list: (params) => apiRequest(`/courses${queryString(params)}`),
  mine: (params) => apiRequest(`/courses/mine${queryString(params)}`),
  get: (id) => apiRequest(`/courses/${encodeURIComponent(id)}`),
  create: (data) =>
    apiRequest('/courses', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    apiRequest(`/courses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
}

export const lessonsApi = {
  list: (courseId) =>
    apiRequest(`/courses/${encodeURIComponent(courseId)}/lessons`),
  get: (courseId, lessonId) =>
    apiRequest(
      `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
    ),
  create: (courseId, data) =>
    apiRequest(`/courses/${encodeURIComponent(courseId)}/lessons`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (courseId, lessonId, data) =>
    apiRequest(
      `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
    ),
  remove: (courseId, lessonId) =>
    apiRequest(
      `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`,
      { method: 'DELETE' },
    ),
  complete: (courseId, lessonId) =>
    apiRequest(
      `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/complete`,
      { method: 'POST' },
    ),
}

export const enrollmentsApi = {
  mine: (params) => apiRequest(`/enrollments/me${queryString(params)}`),
  enroll: (courseId) =>
    apiRequest(`/enrollments/${encodeURIComponent(courseId)}`, {
      method: 'POST',
    }),
}

export const liveSessionsApi = {
    mine: () => apiRequest('/live-sessions/mine'),
    create: (data) =>
      apiRequest('/live-sessions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    cancel: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    start: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/start`, {
        method: 'POST',
      }),
    createPublicLink: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/share-link`, {
        method: 'POST',
      }),
    end: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/end`, {
        method: 'POST',
      }),
    join: (id, inviteToken) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/token`, {
        method: 'POST',
        body: JSON.stringify(inviteToken ? { invite_token: inviteToken } : {}),
      }),
    requestAccess: (id, inviteToken) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/requests`, {
        method: 'POST',
        body: JSON.stringify({ invite_token: inviteToken }),
      }),
    myJoinRequest: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/requests/mine`),
    joinRequests: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/requests`),
    decideJoinRequest: (id, requestId, status) =>
      apiRequest(
        `/live-sessions/${encodeURIComponent(id)}/requests/${encodeURIComponent(requestId)}`,
        { method: 'PATCH', body: JSON.stringify({ status }) },
      ),
    startRecording: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/recording/start`, {
        method: 'POST',
      }),
    stopRecording: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/recording/stop`, {
        method: 'POST',
      }),
    recordingUrl: (id) =>
      apiRequest(`/live-sessions/${encodeURIComponent(id)}/recording`),
    removeParticipant: (id, identity) =>
      apiRequest(
        `/live-sessions/${encodeURIComponent(id)}/participants/${encodeURIComponent(identity)}`,
        { method: 'DELETE' },
      ),
    setScreenSharePermission: (id, identity, allowed) =>
      apiRequest(
        `/live-sessions/${encodeURIComponent(id)}/participants/${encodeURIComponent(identity)}/screen-share`,
        { method: 'PATCH', body: JSON.stringify({ allowed }) },
      ),
    muteParticipant: (id, identity, trackSid) =>
      apiRequest(
        `/live-sessions/${encodeURIComponent(id)}/participants/${encodeURIComponent(identity)}/mute`,
        { method: 'PATCH', body: JSON.stringify({ track_sid: trackSid }) },
      ),
}
