export type UserRole = 'learner' | 'teacher' | 'admin'
export type AuthUser = {
  id: string
  name: string
  email: string
  role: UserRole
  is_active: boolean
  email_verified: boolean
  email_verified_at: string | null
}
export type AuthPayload = {
  user: AuthUser
  access_token: string
  refresh_token: string
  token_type: 'Bearer'
  expires_in: number
  session_id: string
  verification_required?: boolean
  message?: string
}