import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LessonRepository } from '../lessons/lesson.repository.js'
import { S3Storage } from '../uploads/s3-storage.js'
import { LessonResourceController } from './lesson-resource.controller.js'
import { LessonResourceRepository } from './lesson-resource.repository.js'
import { LessonResourceService } from './lesson-resource.service.js'
import { createLessonResourceSchema, lessonResourceParamsSchema, presignUploadSchema, resourceIdParamsSchema } from './lesson-resource.schema.js'
const controller = new LessonResourceController(new LessonResourceService(new LessonResourceRepository(), new CourseRepository(), new LessonRepository(), new EnrollmentRepository(), new S3Storage()))
export const uploadRouter = Router()
uploadRouter.use(authenticate, authorize('teacher', 'admin'))
uploadRouter.post('/presign', validateBody(presignUploadSchema), asyncHandler(controller.presign))
export const lessonResourceRouter = Router({ mergeParams: true })
lessonResourceRouter.use(authenticate)
lessonResourceRouter.get('/', validateParams(lessonResourceParamsSchema), asyncHandler(controller.list))
lessonResourceRouter.post('/', authorize('teacher', 'admin'), validateParams(lessonResourceParamsSchema), validateBody(createLessonResourceSchema), asyncHandler(controller.create))
export const resourceDownloadRouter = Router()
resourceDownloadRouter.use(authenticate)
resourceDownloadRouter.get('/:resourceId/download', validateParams(resourceIdParamsSchema), asyncHandler(controller.download))
resourceDownloadRouter.delete('/:resourceId', authorize('teacher', 'admin'), validateParams(resourceIdParamsSchema), asyncHandler(controller.delete))
