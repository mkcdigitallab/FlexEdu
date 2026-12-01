import { Router } from 'express'
import { optionalAuthenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LessonRepository } from '../lessons/lesson.repository.js'
import { LessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import { CourseModuleController } from './course-module.controller.js'
import { CourseModuleRepository } from './course-module.repository.js'
import { CourseModuleService } from './course-module.service.js'
import { courseModuleParamsSchema, createCourseModuleSchema, reorderCourseModulesSchema, updateCourseModuleSchema } from './course-module.schema.js'

const controller = new CourseModuleController(new CourseModuleService(new CourseModuleRepository(), new CourseRepository(), new EnrollmentRepository(), new LessonRepository(), new LessonProgressRepository()))
export const courseModuleRouter = Router({ mergeParams: true })
export const courseCurriculumRouter = Router({ mergeParams: true })
courseModuleRouter.use(optionalAuthenticate)
courseModuleRouter.get('/', validateParams(courseModuleParamsSchema), asyncHandler(controller.list))
courseModuleRouter.post('/', authorize('teacher', 'admin'), validateParams(courseModuleParamsSchema), validateBody(createCourseModuleSchema), asyncHandler(controller.create))
courseModuleRouter.put('/order', authorize('teacher', 'admin'), validateParams(courseModuleParamsSchema), validateBody(reorderCourseModulesSchema), asyncHandler(controller.reorder))
courseModuleRouter.get('/curriculum', validateParams(courseModuleParamsSchema), asyncHandler(controller.curriculum))
courseModuleRouter.patch('/:moduleId', authorize('teacher', 'admin'), validateParams(courseModuleParamsSchema), validateBody(updateCourseModuleSchema), asyncHandler(controller.update))
courseModuleRouter.delete('/:moduleId', authorize('teacher', 'admin'), validateParams(courseModuleParamsSchema), asyncHandler(controller.delete))

courseCurriculumRouter.use(optionalAuthenticate)
courseCurriculumRouter.get('/', validateParams(courseModuleParamsSchema), asyncHandler(controller.curriculum))
