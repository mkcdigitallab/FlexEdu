import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { apiRequest, tokenStore } from '../../lib/api/client'
import type { AuthPayload, AuthUser } from './auth.types'

type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  authNotice: string | null
  signIn: (email: string, password: string) => Promise<AuthUser>
  signUp: (input: { name: string; email: string; password: string; password_confirmation: string }) => Promise<AuthPayload>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}
const AuthContext = createContext<AuthContextValue | null>(null)

function saveSession(payload: AuthPayload) {
  tokenStore.set(payload.access_token)
  tokenStore.setRefresh(payload.refresh_token)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const refreshUser = useCallback(async () => {
    if (!tokenStore.getRefresh()) { setLoading(false); return }
    try {
      const result = await apiRequest<AuthUser>('/auth/me')
      setUser(result.data)
    } catch { tokenStore.clear(); setUser(null) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    void refreshUser()
    const onSessionExpired = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail
      tokenStore.clear()
      setUser(null)
      setAuthNotice(detail?.message || 'Votre session a expiré. Reconnectez-vous.')
    }
    window.addEventListener('flexedu:session-expired', onSessionExpired)
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('flexedu-auth') : null
    channel?.addEventListener('message', event => {
      if (event.data === 'signed-out') { tokenStore.clear(); setUser(null) }
    })
    return () => { channel?.close(); window.removeEventListener('flexedu:session-expired', onSessionExpired) }
  }, [refreshUser])

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<AuthPayload>('/auth/login', { method: 'POST', auth: false, body: { email, password } })
    saveSession(result.data)
    setUser(result.data.user)
    setAuthNotice(null)
    return result.data.user
  }, [])

  const signUp = useCallback(async (input: { name: string; email: string; password: string; password_confirmation: string }) => {
    const result = await apiRequest<AuthPayload>('/auth/register', { method: 'POST', auth: false, body: input })
    saveSession(result.data)
    setUser(result.data.user)
    setAuthNotice(null)
    return result.data
  }, [])

  const signOut = useCallback(async () => {
    const refreshToken = tokenStore.getRefresh()
    try {
      if (refreshToken) await apiRequest('/auth/logout', { method: 'POST', auth: false, retryAuth: false, body: { refresh_token: refreshToken } })
    } finally {
      tokenStore.clear()
      setUser(null)
      setAuthNotice(null)
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('flexedu-auth')
        channel.postMessage('signed-out')
        channel.close()
      }
    }
  }, [])

  const value = useMemo(() => ({ user, loading, authNotice, signIn, signUp, signOut, refreshUser }), [user, loading, authNotice, signIn, signUp, signOut, refreshUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider.')
  return context
}