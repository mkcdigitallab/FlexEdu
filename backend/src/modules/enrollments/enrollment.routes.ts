import { Router } from 'express'
import { authenticate, authorize, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentController } from './enrollment.controller.js'
import { EnrollmentRepository } from './enrollment.repository.js'
import {
  bulkEnrollStudentsSchema,
  courseIdParamsSchema,
  listMyEnrollmentsSchema,
  listCourseStudentsSchema,
} from './enrollment.schema.js'
import { EnrollmentService } from './enrollment.service.js'
import { LessonRepository } from '../lessons/lesson.repository.js'
import { LessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import { LearningProgressController } from '../lessons/learning-progress.controller.js'
import { LearningProgressService } from '../lessons/learning-progress.service.js'
import { QuizRepository } from '../quizzes/quiz.repository.js'
import { asyncHandler } from '../../shared/async-handler.js'

const enrollmentRepository = new EnrollmentRepository()
const courseRepository = new CourseRepository()
const enrollmentService = new EnrollmentService(
  enrollmentRepository,
  courseRepository
)
export const enrollmentController = new EnrollmentController(enrollmentService)
const learningProgressController = new LearningProgressController(new LearningProgressService(courseRepository, enrollmentRepository, new LessonRepository(), new LessonProgressRepository(), new QuizRepository()))

const enrollmentRouter = Router()
export const testCourseEnrollmentRouter = Router()
export const courseBulkEnrollmentRouter = Router({ mergeParams: true })

courseBulkEnrollmentRouter.post(
  '/bulk',
  authenticate,
  authorize('teacher', 'admin'),
  requireVerifiedEmail,
  validateParams(courseIdParamsSchema),
  validateBody(bulkEnrollStudentsSchema),
  asyncHandler(enrollmentController.enrollMany),
)

testCourseEnrollmentRouter.post(
  '/:courseId/enrolers',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(bulkEnrollStudentsSchema),
  asyncHandler(enrollmentController.enrollMany),
)

enrollmentRouter.use(authenticate)

enrollmentRouter.post(
  '/:courseId',
  authorize('learner'),
  requireVerifiedEmail,
  validateParams(courseIdParamsSchema),
  asyncHandler(enrollmentController.enroll),
)

enrollmentRouter.delete(
  '/:courseId',
  authorize('learner'),
  validateParams(courseIdParamsSchema),
  asyncHandler(enrollmentController.cancel),
)

enrollmentRouter.get(
  '/:courseId/progress',
  authorize('learner'),
  validateParams(courseIdParamsSchema),
  asyncHandler(learningProgressController.getCourseProgress),
)

enrollmentRouter.get(
  '/me',
  validateQuery(listMyEnrollmentsSchema),
  asyncHandler(enrollmentController.mine)
)

export { enrollmentRouter }

export const courseStudentRouter = Router({ mergeParams: true })
courseStudentRouter.use(authenticate, authorize('teacher', 'admin'))
courseStudentRouter.get('/', validateParams(courseIdParamsSchema), validateQuery(listCourseStudentsSchema), asyncHandler(enrollmentController.students))
