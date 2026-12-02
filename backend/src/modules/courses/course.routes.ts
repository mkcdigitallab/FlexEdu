import { Router } from 'express'
import { createRateLimiter, generalRateLimitKey } from '../../middlewares/rate-limit.js'
import {
  authenticate,
  optionalAuthenticate,
  authorize,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseController } from './course.controller.js'
import { CourseRepository } from './course.repository.js'
import {
  createCourseSchema,
  courseIdParamsSchema,
  listCoursesSchema,
  listTeacherCoursesSchema,
  testCoursesQuerySchema,
  updateCourseSchema,
} from './course.schema.js'
import { CourseService } from './course.service.js'
const createCourseLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: generalRateLimitKey,
})
const courseRepository = new CourseRepository()
const courseService = new CourseService(courseRepository)
const courseController = new CourseController(courseService)

const courseRouter = Router()
const testCourseRouter = Router()

testCourseRouter.get(
  '/',
  authenticate,
  validateQuery(testCoursesQuerySchema),
  asyncHandler(courseController.testIndex)
)

courseRouter.get(
  '/',
  validateQuery(listCoursesSchema),
  asyncHandler(courseController.index)
)

courseRouter.get(
  '/mine',
  authenticate,
  authorize('teacher', 'admin'),
  validateQuery(listTeacherCoursesSchema),
  asyncHandler(courseController.mine),
)

courseRouter.post(
  '/',
  authenticate,
  createCourseLimiter,
  authorize('teacher', 'admin'),
  requireVerifiedEmail,
  validateBody(createCourseSchema),
  asyncHandler(courseController.create)
)

courseRouter.get(
  '/:id',
  optionalAuthenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.show)
)

courseRouter.patch(
  '/:id',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(courseController.update)
)

courseRouter.delete(
  '/:id',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.archive),
)

export { courseRouter, testCourseRouter }
