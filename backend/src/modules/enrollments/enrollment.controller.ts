import { NextFunction, Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import {
  BulkEnrollStudentsInput,
  CourseIdParams,
  ListMyEnrollmentsQuery,
  ListCourseStudentsQuery,
} from './enrollment.schema.js'
import { EnrollmentService } from './enrollment.service.js'

export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  enroll = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { courseId } = request.validated?.params as CourseIdParams
      const userId = request.auth!.userId

      const enrollment = await this.enrollmentService.enroll(userId, courseId)

      sendSuccess(response, enrollment, 201)
    } catch (error) {
      next(error)
    }
  }

  cancel = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { courseId } = request.validated?.params as CourseIdParams
      const enrollment = await this.enrollmentService.cancel(request.auth!.userId, courseId)
      sendSuccess(response, enrollment, 200)
    } catch (error) {
      next(error)
    }
  }

  enrollMany = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { courseId } = request.validated?.params as CourseIdParams
      const { student_ids: studentIds } =
        request.validated?.body as BulkEnrollStudentsInput
      const { userId, role } = request.auth!

      const { enrolledCount } = await this.enrollmentService.enrollMany(
        courseId,
        studentIds,
        { userId, role },
      )

      response.status(201).json({
        success: true,
        message: `${enrolledCount} étudiant${enrolledCount > 1 ? 's' : ''} ajouté${enrolledCount > 1 ? 's' : ''} au cours.`,
      })
    } catch (error) {
      next(error)
    }
  }

  students = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const { courseId } = request.validated?.params as CourseIdParams
      const query = request.validated?.query as ListCourseStudentsQuery
      const result = await this.enrollmentService.listStudents(courseId, { userId: request.auth!.userId, role: request.auth!.role }, query)
      sendSuccess(response, result.items, 200, result.pagination)
    } catch (error) { next(error) }
  }

  mine = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = request.validated?.query as ListMyEnrollmentsQuery
      const userId = request.auth!.userId

      const { items, pagination } = await this.enrollmentService.listMine(
        userId,
        query
      )

      sendSuccess(response, items, 200, pagination)
    } catch (error) {
      next(error)
    }
  }
}
