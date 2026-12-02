import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { RequireAuth } from './RequireAuth'
import { HomePage } from '../features/public/HomePage'
import { CoursesPage } from '../features/catalog/CoursesPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { ForbiddenPage } from '../features/public/ForbiddenPage'
import { NotFoundPage } from '../features/public/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: '403', element: <ForbiddenPage /> },
      { element: <RequireAuth />, children: [
        { path: 'dashboard', element: <DashboardPage /> },
      ] },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])