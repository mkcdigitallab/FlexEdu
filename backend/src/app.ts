import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import swaggerUi from 'swagger-ui-express'
import { env } from './config/env.js'
import { logger } from './config/logger.js'
import { openApiDocument } from './config/openapi.js'
import { initializeModels } from './database/models.js'
import { sequelize } from './database/sequelize.js'
import { errorHandler } from './middlewares/error-handler.js'
import { notFound } from './middlewares/not-found.js'
import { requestId } from './middlewares/request-id.js'
import { createRateLimiter, generalRateLimitKey } from './middlewares/rate-limit.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { demoRouter } from './modules/demo/demo.routes.js'
import { userRouter } from './modules/users/user.routes.js'
import { teacherProfileRouter } from './modules/users/teacher-profile.routes.js'
import { asyncHandler } from './shared/async-handler.js'
import { sendSuccess } from './shared/api-response.js'
import { courseRouter, testCourseRouter } from './modules/courses/course.routes.js'
import {
  enrollmentRouter,
  testCourseEnrollmentRouter,
  courseBulkEnrollmentRouter,
  courseStudentRouter,
} from './modules/enrollments/enrollment.routes.js'
import { liveSessionRouter } from './modules/live-sessions/live-session.routes.js'
import { lessonRouter } from './modules/lessons/lesson.routes.js'
import { courseCurriculumRouter, courseModuleRouter } from './modules/course-modules/course-module.routes.js'
import { categoryRouter } from './modules/categories/category.routes.js'
import { certificateRouter } from './modules/certificates/certificate.routes.js'
import { lessonResourceRouter, resourceDownloadRouter, uploadRouter } from './modules/lesson-resources/lesson-resource.routes.js'
import { courseReviewRouter, reviewRouter } from './modules/course-reviews/course-review.routes.js'
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js'
import { courseQuizRouter, quizRouter, quizAttemptRouter } from './modules/quizzes/quiz.routes.js'

initializeModels()

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', env.TRUST_PROXY)
app.use(requestId)
app.use(pinoHttp({ logger }))
app.use(helmet())
const corsOrigins = new Set(
  [env.FRONTEND_URL, ...env.CORS_ORIGINS.split(',')]
    .map((origin) => origin.trim())
    .filter(Boolean),
)
app.use(cors({
  origin(origin, callback) {
    return callback(null, !origin || corsOrigins.has(origin))
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false }))
app.use(
  createRateLimiter({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    keyGenerator: generalRateLimitKey,
  }),
)

app.get('/api/health', (_request, response) =>
  sendSuccess(response, {
    status: 'ok',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  }),
)
app.get(
  '/api/health/database',
  asyncHandler(async (_request, response) => {
    await sequelize.authenticate()
    return sendSuccess(response, { status: 'ok', database: 'reachable' })
  }),
)
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument))
app.use('/api/auth', authRouter)
app.use('/api/users', userRouter)
app.use('/api/teachers', teacherProfileRouter)
app.use('/api/categories', categoryRouter)
app.use('/api/certificates', certificateRouter)
app.use('/api/uploads', uploadRouter)
app.use('/api/courses/:courseId/lessons/:lessonId/resources', lessonResourceRouter)
app.use('/api/lesson-resources', resourceDownloadRouter)
app.use('/api/courses/:courseId/reviews', courseReviewRouter)
app.use('/api/courses/:courseId/quizzes', courseQuizRouter)
app.use('/api/quizzes', quizRouter)
app.use('/api/quiz-attempts', quizAttemptRouter)
app.use('/api/reviews', reviewRouter)
app.use('/api/dashboard', dashboardRouter)
if (env.NODE_ENV !== 'production') {
  app.use('/api/demo', demoRouter)
  app.use('/test/courses', testCourseRouter)
  app.use('/test/courses', testCourseEnrollmentRouter)
}
app.use('/api/courses', courseRouter)
app.use('/api/courses/:courseId/enrollments', courseBulkEnrollmentRouter)
app.use('/api/courses/:courseId/students', courseStudentRouter)
app.use('/api/courses/:courseId/curriculum', courseCurriculumRouter)
app.use('/api/courses/:courseId/modules', courseModuleRouter)
app.use('/api/courses/:courseId/lessons', lessonRouter)
app.use('/api/enrollments', enrollmentRouter)
app.use('/api/live-sessions', liveSessionRouter)

app.use(notFound)
app.use(errorHandler)
