import { Router } from 'express'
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
import { S3Storage } from '../uploads/s3-storage.js'
import { createRateLimiter } from '../../middlewares/rate-limit.js'

const createCourseLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
})
const courseRepository = new CourseRepository()
const courseService = new CourseService(courseRepository, new S3Storage())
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
  '/:id/cover',
  optionalAuthenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.cover),
)

courseRouter.get(
  '/:id',
  optionalAuthenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.show)
)

courseRouter.delete(
  '/:id',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.archive),
)

courseRouter.patch(
  '/:id',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(courseController.update)
)


export { courseRouter, testCourseRouter }
