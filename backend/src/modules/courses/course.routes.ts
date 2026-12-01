import { Router } from 'express'
import {
  authenticate,
  optionalAuthenticate,
  authorize,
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
import rateLimit from 'express-rate-limit'

const createCourseLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Trop de créations de cours. Réessayez plus tard.',
    },
  },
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
  authorize('teacher'),
  validateQuery(listTeacherCoursesSchema),
  asyncHandler(courseController.mine),
)

courseRouter.post(
  '/',
  authenticate,
  createCourseLimiter,
  authorize('teacher', 'admin'),
  validateBody(createCourseSchema),
  asyncHandler(courseController.create)
)

courseRouter.get(
  '/:id',
  optionalAuthenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(courseController.show)
)

export { courseRouter, testCourseRouter }

courseRouter.patch(
  '/:id',
  authenticate,
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(courseController.update)
)
