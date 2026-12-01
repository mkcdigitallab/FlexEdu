import { NextFunction, Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js' // Ajustez le chemin selon votre projet
import {
  CourseIdParams,
  CreateCourseBody,
  ListCoursesQuery,
  ListTeacherCoursesQuery,
  TestCoursesQuery,
  UpdateCourseBody,
} from './course.schema.js'
import { CourseService } from './course.service.js'

export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  index = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = request.validated?.query as ListCoursesQuery

      const { items, pagination } = await this.courseService.list(query)

      sendSuccess(response, items, 200, pagination)
    } catch (error) {
      next(error)
    }
  }

  mine = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = request.validated?.query as ListTeacherCoursesQuery
      const { items, pagination } = await this.courseService.listByTeacher(
        request.auth!.role === 'admin' ? undefined : request.auth!.userId,
        query,
      )

      sendSuccess(response, items, 200, pagination)
    } catch (error) {
      next(error)
    }
  }

  testIndex = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = { ...(request.validated?.query as TestCoursesQuery), sort: 'newest' as const }
      const { items, pagination } = await this.courseService.list({ ...query, sort: 'newest' })
      const auth = request.auth!

      response.status(200).json({
        success: true,
        courses: items,
        extra: pagination,
        user: {
          id: auth.userId,
          email: auth.email,
          role: auth.role,
        },
      })
    } catch (error) {
      next(error)
    }
  }

  create = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const body = request.validated?.body as CreateCourseBody

      const teacherId = request.auth!.userId

      const course = await this.courseService.create(body, teacherId)

      response.location(`/api/courses/${course.id}`)

      sendSuccess(response, course, 201)
    } catch (error) {
      next(error)
    }
  }
  cover = async (request: Request, response: Response) => {
    const { id } = request.validated!.params as CourseIdParams
    const requester = request.auth ? { userId: request.auth.userId, role: request.auth.role } : undefined
    return sendSuccess(response, await this.courseService.getCover(id, requester))
  }

  show = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = request.validated?.params as CourseIdParams
    const requester = request.auth
      ? {
          userId: request.auth.userId,
          role: request.auth.role,
        }
      : undefined

    const course = await this.courseService.getById(id, requester)

    sendSuccess(response, course, 200)
  } catch (error) {
    next(error)
  }
}
archive = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = request.validated?.params as CourseIdParams
    const requester = { userId: request.auth!.userId, role: request.auth!.role }
    const course = await this.courseService.archive(id, requester)
    sendSuccess(response, course, 200)
  } catch (error) {
    next(error)
  }
}
update = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = request.validated?.params as CourseIdParams
    const body = request.validated?.body as UpdateCourseBody
    const requester = {
      userId: request.auth!.userId,
      role: request.auth!.role,
    }

    const updatedCourse = await this.courseService.update(id, body, requester)

    sendSuccess(response, updatedCourse, 200)
  } catch (error) {
    next(error)
  }
}
}
