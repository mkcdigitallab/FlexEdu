import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { CourseReviewController } from './course-review.controller.js'
import { CourseReviewRepository } from './course-review.repository.js'
import { CourseReviewService } from './course-review.service.js'
import { courseReviewParamsSchema, createCourseReviewSchema, listCourseReviewsSchema, moderateCourseReviewSchema, reviewIdParamsSchema, updateCourseReviewSchema, listReviewModerationSchema } from './course-review.schema.js'
const controller = new CourseReviewController(new CourseReviewService(new CourseReviewRepository(), new CourseRepository(), new EnrollmentRepository()))
export const courseReviewRouter = Router({ mergeParams: true })
courseReviewRouter.get('/', validateParams(courseReviewParamsSchema), validateQuery(listCourseReviewsSchema), asyncHandler(controller.list))
courseReviewRouter.post('/', authenticate, authorize('learner'), validateParams(courseReviewParamsSchema), validateBody(createCourseReviewSchema), asyncHandler(controller.create))
export const reviewRouter = Router()
reviewRouter.get('/admin', authenticate, authorize('admin'), validateQuery(listReviewModerationSchema), asyncHandler(controller.listForModeration))
reviewRouter.patch('/:reviewId', authenticate, authorize('learner', 'admin'), validateParams(reviewIdParamsSchema), validateBody(updateCourseReviewSchema), asyncHandler(controller.update))
reviewRouter.patch('/:reviewId/moderation', authenticate, authorize('admin'), validateParams(reviewIdParamsSchema), validateBody(moderateCourseReviewSchema), asyncHandler(controller.moderate))
reviewRouter.delete('/:reviewId', authenticate, authorize('learner', 'admin'), validateParams(reviewIdParamsSchema), asyncHandler(controller.delete))
