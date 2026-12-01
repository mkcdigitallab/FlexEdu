import { Router } from 'express'
import { optionalAuthenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LessonController } from './lesson.controller.js'
import { LessonRepository } from './lesson.repository.js'
import { LessonProgressRepository } from './lesson-progress.repository.js'
import { courseIdParamsSchema, createLessonSchema, lessonParamsSchema, reorderLessonsSchema, updateLessonSchema } from './lesson.schema.js'
import { LessonService } from './lesson.service.js'
import { LearningProgressController } from './learning-progress.controller.js'
import { LearningProgressService } from './learning-progress.service.js'
import { saveLessonPositionSchema } from './learning-progress.schema.js'
import { CertificateRepository } from '../certificates/certificate.repository.js'
import { CertificateService } from '../certificates/certificate.service.js'
import { QuizRepository } from '../quizzes/quiz.repository.js'

const controller = new LessonController(
  new LessonService(
    new LessonRepository(),
    new CourseRepository(),
    new EnrollmentRepository(),
    new LessonProgressRepository(),
    new CertificateService(new CertificateRepository()),
  new QuizRepository(),
  ),
)

const progressController = new LearningProgressController(new LearningProgressService(new CourseRepository(), new EnrollmentRepository(), new LessonRepository(), new LessonProgressRepository(), new QuizRepository()))

export const lessonRouter = Router({ mergeParams: true })

lessonRouter.use(optionalAuthenticate)

lessonRouter.get(
  '/',
  validateParams(courseIdParamsSchema),
  asyncHandler(controller.list),
)

lessonRouter.put(
  '/order',
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(reorderLessonsSchema),
  asyncHandler(controller.reorder),
)

lessonRouter.get(
  '/:lessonId',
  validateParams(lessonParamsSchema),
  asyncHandler(controller.show),
)

lessonRouter.post(
  '/:lessonId/progress',
  authorize('learner'),
  validateParams(lessonParamsSchema),
  validateBody(saveLessonPositionSchema),
  asyncHandler(progressController.savePosition),
)

lessonRouter.post(
  '/:lessonId/complete',
  authorize('learner'),
  validateParams(lessonParamsSchema),
  asyncHandler(controller.complete),
)

lessonRouter.post(
  '/',
  authorize('teacher', 'admin'),
  validateParams(courseIdParamsSchema),
  validateBody(createLessonSchema),
  asyncHandler(controller.create),
)

lessonRouter.post(
  '/:lessonId/duplicate',
  authorize('teacher', 'admin'),
  validateParams(lessonParamsSchema),
  asyncHandler(controller.duplicate),
)

lessonRouter.patch(
  '/:lessonId',
  authorize('teacher', 'admin'),
  validateParams(lessonParamsSchema),
  validateBody(updateLessonSchema),
  asyncHandler(controller.update),
)

lessonRouter.delete(
  '/:lessonId',
  authorize('teacher', 'admin'),
  validateParams(lessonParamsSchema),
  asyncHandler(controller.delete),
)
