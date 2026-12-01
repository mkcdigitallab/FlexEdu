import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/useAuth.js'
import { Auth } from './pages/Auth.jsx'
import { Courses } from './pages/Courses.jsx'
import { CourseDetail } from './pages/CourseDetail.jsx'
import { CreateCourse } from './pages/CreateCourse.jsx'
import { Home } from './pages/Home.jsx'
import { LearnerSpace } from './pages/LearnerSpace.jsx'
import { LiveSessions } from './pages/LiveSessions.jsx'
import { TeacherSpace } from './pages/TeacherSpace.jsx'

const LiveRoom = lazy(() =>
  import('./pages/LiveRoom.jsx').then((module) => ({ default: module.LiveRoom })),
)

function AuthRoute({ children }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  return isAuthenticated ? (
    children
  ) : (
    <Navigate
      to="/login"
      replace
      state={{ from: `${location.pathname}${location.search}${location.hash}` }}
    />
  )
}

function RoleRoute({ role, children }) {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === role) return children

  const destination =
    user?.role === 'teacher'
      ? '/teacher'
      : user?.role === 'learner'
        ? '/my-courses'
        : '/courses'

  return <Navigate to={destination} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/courses" element={<Courses />} />
      <Route path="/courses/:id" element={<CourseDetail />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route
        path="/my-courses"
        element={
          <RoleRoute role="learner">
            <LearnerSpace />
          </RoleRoute>
        }
      />
      <Route
        path="/teacher"
        element={
          <RoleRoute role="teacher">
            <TeacherSpace />
          </RoleRoute>
        }
      />
      <Route
        path="/create-course"
        element={
          <RoleRoute role="teacher">
            <CreateCourse />
          </RoleRoute>
        }
      />
      <Route
        path="/live"
        element={
          <AuthRoute>
            <LiveSessions />
          </AuthRoute>
        }
      />
      <Route
        path="/live/:id"
        element={
          <AuthRoute>
            <Suspense fallback={<div className="state">Chargement de la salle…</div>}>
              <LiveRoom />
            </Suspense>
          </AuthRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
