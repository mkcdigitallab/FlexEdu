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
} from './enrollment.schema.js'
import { EnrollmentService } from './enrollment.service.js'
import { asyncHandler } from '../../shared/async-handler.js'

const enrollmentRepository = new EnrollmentRepository()
const courseRepository = new CourseRepository()
const enrollmentService = new EnrollmentService(
  enrollmentRepository,
  courseRepository
)
export const enrollmentController = new EnrollmentController(enrollmentService)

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
  '/me',
  validateQuery(listMyEnrollmentsSchema),
  asyncHandler(enrollmentController.mine)
)

export { enrollmentRouter }
