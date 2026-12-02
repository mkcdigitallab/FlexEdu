import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { RequireAuth } from './RequireAuth'
import { HomePage } from '../features/public/HomePage'
import { CoursesPage } from '../features/catalog/CoursesPage'
import { CourseDetailPage } from '../features/catalog/CourseDetailPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { VerificationPage } from '../features/auth/VerificationPage'
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { MyCoursesPage } from '../features/enrollments/MyCoursesPage'
import { CoursePlayerPage } from '../features/player/CoursePlayerPage'
import { ProfilePage } from '../features/profile/ProfilePage'
import { QuizListPage } from '../features/quiz/QuizListPage'
import { QuizAttemptPage } from '../features/quiz/QuizAttemptPage'
import { CertificatesPage } from '../features/certificates/CertificatesPage'
import { CertificateVerifyPage } from '../features/certificates/CertificateVerifyPage'
import { TeacherDashboard } from '../features/teacher/TeacherDashboard'
import { TeacherLivesPage } from '../features/teacher/TeacherLivesPage'
import { LiveReportPage } from '../features/teacher/LiveReportPage'
import { CreateCoursePage } from '../features/teacher/CreateCoursePage'
import { CourseBuilderPage } from '../features/teacher/CourseBuilderPage'
import { QuizBuilderPage } from '../features/teacher/QuizBuilderPage'
import { AdminDashboard } from '../features/admin/AdminDashboard'
import { LiveRoomPage } from '../features/live/LiveRoomPage'
import { ForbiddenPage } from '../features/public/ForbiddenPage'
import { NotFoundPage } from '../features/public/NotFoundPage'
export const router=createBrowserRouter([{path:'/',element:<AppLayout/>,errorElement:<NotFoundPage/>,children:[
 {index:true,element:<HomePage/>},{path:'courses',element:<CoursesPage/>},{path:'courses/:courseId',element:<CourseDetailPage/>},{path:'login',element:<LoginPage/>},{path:'register',element:<RegisterPage/>},{path:'verify-email',element:<VerificationPage/>},{path:'forgot-password',element:<ForgotPasswordPage/>},{path:'reset-password',element:<ResetPasswordPage/>},{path:'403',element:<ForbiddenPage/>},{path:'certificates/:certificateId/verify',element:<CertificateVerifyPage/>},
 {element:<RequireAuth/>,children:[{path:'dashboard',element:<DashboardPage/>},{path:'my-courses',element:<MyCoursesPage/>},{path:'learn/:courseId',element:<CoursePlayerPage/>},{path:'learn/:courseId/quizzes',element:<QuizListPage/>},{path:'quizzes/:quizId',element:<QuizAttemptPage/>},{path:'certificates',element:<CertificatesPage/>},{path:'settings',element:<ProfilePage/>},{path:'live/:id',element:<LiveRoomPage/>}]},
 {element:<RequireAuth roles={['teacher','admin']}/>,children:[{path:'teacher',element:<TeacherDashboard/>},{path:'teacher/courses/new',element:<CreateCoursePage/>},{path:'teacher/courses/:courseId',element:<CourseBuilderPage/>},{path:'teacher/courses/:courseId/quizzes/new',element:<QuizBuilderPage/>},{path:'teacher/lives',element:<TeacherLivesPage/>},{path:'teacher/lives/:id/report',element:<LiveReportPage/>}]},
 {element:<RequireAuth roles={['admin']}/>,children:[{path:'admin',element:<AdminDashboard/>}]},
 {path:'*',element:<NotFoundPage/>}
]}])