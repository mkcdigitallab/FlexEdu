import { Router } from 'express'
import {
  authenticate,
  authorize,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { sendSuccess } from '../../shared/api-response.js'
import { CourseRepository } from '../courses/course.repository.js'
import type { RequesterContext } from '../courses/course.service.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LessonRepository } from '../lessons/lesson.repository.js'
import { LessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import { CertificateRepository } from '../certificates/certificate.repository.js'
import { CertificateService } from '../certificates/certificate.service.js'
import {
  createQuizSchema,
  quizCourseParamsSchema,
  quizIdParamsSchema,
  submitQuizAttemptSchema,
  updateQuizSchema,
} from './quiz.schema.js'
import { QuizRepository } from './quiz.repository.js'
import { QuizService } from './quiz.service.js'

const service = new QuizService(
  new QuizRepository(),
  new CourseRepository(),
  new EnrollmentRepository(),
  new LessonRepository(),
  new LessonProgressRepository(),
  new CertificateService(new CertificateRepository()),
)

export const quizRouter = Router()

const requester = (request: Parameters<typeof authenticate>[0]): RequesterContext => ({
  userId: request.auth!.userId,
  role: request.auth!.role,
  name: request.auth!.name,
})

quizRouter.get(
  '/courses/:courseId/quizzes',
  authenticate,
  validateParams(quizCourseParamsSchema),
  asyncHandler(async (request, response) => {
    const { courseId } = request.validated?.params as typeof quizCourseParamsSchema._output
    sendSuccess(response, await service.listByCourse(courseId, requester(request)))
  }),
)

quizRouter.post(
  '/courses/:courseId/quizzes',
  authenticate,
  authorize('teacher', 'admin'),
  requireVerifiedEmail,
  validateParams(quizCourseParamsSchema),
  validateBody(createQuizSchema),
  asyncHandler(async (request, response) => {
    const { courseId } = request.validated?.params as typeof quizCourseParamsSchema._output
    const input = request.validated?.body as typeof createQuizSchema._output
    sendSuccess(response, await service.create(courseId, input, requester(request)), 201)
  }),
)

quizRouter.get(
  '/quizzes/:quizId',
  authenticate,
  validateParams(quizIdParamsSchema),
  asyncHandler(async (request, response) => {
    const { quizId } = request.validated?.params as typeof quizIdParamsSchema._output
    sendSuccess(response, await service.show(quizId, requester(request)))
  }),
)

quizRouter.patch(
  '/quizzes/:quizId',
  authenticate,
  authorize('teacher', 'admin'),
  requireVerifiedEmail,
  validateParams(quizIdParamsSchema),
  validateBody(updateQuizSchema),
  asyncHandler(async (request, response) => {
    const { quizId } = request.validated?.params as typeof quizIdParamsSchema._output
    const input = request.validated?.body as typeof updateQuizSchema._output
    sendSuccess(response, await service.update(quizId, input, requester(request)))
  }),
)

quizRouter.post(
  '/quizzes/:quizId/attempts',
  authenticate,
  authorize('learner'),
  requireVerifiedEmail,
  validateParams(quizIdParamsSchema),
  validateBody(submitQuizAttemptSchema),
  asyncHandler(async (request, response) => {
    const { quizId } = request.validated?.params as typeof quizIdParamsSchema._output
    const input = request.validated?.body as typeof submitQuizAttemptSchema._output
    sendSuccess(response, await service.submit(quizId, input, requester(request)), 201)
  }),
)

quizRouter.get(
  '/quizzes/:quizId/attempts/me',
  authenticate,
  authorize('learner'),
  validateParams(quizIdParamsSchema),
  asyncHandler(async (request, response) => {
    const { quizId } = request.validated?.params as typeof quizIdParamsSchema._output
    sendSuccess(response, await service.listMyAttempts(quizId, requester(request)))
  }),
)
