import { Router } from 'express'
import { authenticate, optionalAuthenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { QuizRepository } from './quiz.repository.js'
import { QuizService } from './quiz.service.js'
import { QuizController } from './quiz.controller.js'
import { attemptParamsSchema, courseQuizParamsSchema, createQuizSchema, quizParamsSchema, replaceQuizQuestionsSchema, submitQuizAttemptSchema, updateQuizSchema } from './quiz.schema.js'
const controller=new QuizController(new QuizService(new QuizRepository(),new CourseRepository(),new EnrollmentRepository()))
export const courseQuizRouter=Router({mergeParams:true})
courseQuizRouter.use(optionalAuthenticate)
courseQuizRouter.get('/',validateParams(courseQuizParamsSchema),asyncHandler(controller.list))
courseQuizRouter.post('/',authenticate,authorize('teacher','admin'),validateParams(courseQuizParamsSchema),validateBody(createQuizSchema),asyncHandler(controller.create))
export const quizRouter=Router()
quizRouter.use(optionalAuthenticate)
quizRouter.get('/:quizId',validateParams(quizParamsSchema),asyncHandler(controller.show))
quizRouter.patch('/:quizId',authenticate,authorize('teacher','admin'),validateParams(quizParamsSchema),validateBody(updateQuizSchema),asyncHandler(controller.update))
quizRouter.put('/:quizId/questions',authenticate,authorize('teacher','admin'),validateParams(quizParamsSchema),validateBody(replaceQuizQuestionsSchema),asyncHandler(controller.replaceQuestions))
quizRouter.delete('/:quizId',authenticate,authorize('teacher','admin'),validateParams(quizParamsSchema),asyncHandler(controller.delete))
quizRouter.post('/:quizId/attempts',authenticate,authorize('learner'),validateParams(quizParamsSchema),asyncHandler(controller.start))
quizRouter.get('/:quizId/attempts/me',authenticate,authorize('learner'),validateParams(quizParamsSchema),asyncHandler(controller.myAttempts))
export const quizAttemptRouter=Router()
quizAttemptRouter.post('/:attemptId/submit',authenticate,authorize('learner'),validateParams(attemptParamsSchema),validateBody(submitQuizAttemptSchema),asyncHandler(controller.submit))
