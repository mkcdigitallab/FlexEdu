import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { getCurrentReturnPath } from '../features/auth/returnPath'
import type { UserRole } from '../features/auth/auth.types'

export function RequireAuth({ roles }: { roles?: UserRole[] }) {
  const { user, loading, authNotice } = useAuth()
  const location = useLocation()
  if (loading) return <div className="page-wrap state-page"><p>Préparation de votre espace…</p></div>
  if (!user) return <Navigate to="/login" replace state={{ from: getCurrentReturnPath(location), reason: authNotice }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/403" replace />
  return <Outlet />
}