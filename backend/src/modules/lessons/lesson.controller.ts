import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { CourseIdParams, CreateLessonBody, LessonParams, UpdateLessonBody } from './lesson.schema.js'
import { LessonService } from './lesson.service.js'

export class LessonController {
  constructor(private readonly service: LessonService) {}

  private requester(request: Request): RequesterContext | undefined {
    if (!request.auth) return undefined
    return { userId: request.auth.userId, role: request.auth.role }
  }

  list = async (request: Request, response: Response): Promise<void> => {
    const { courseId } = request.validated?.params as CourseIdParams
    const lessons = await this.service.list(courseId, this.requester(request))
    sendSuccess(response, lessons)
  }

  show = async (request: Request, response: Response): Promise<void> => {
    const { courseId, lessonId } = request.validated?.params as LessonParams
    const lesson = await this.service.get(courseId, lessonId, this.requester(request)!)
    sendSuccess(response, lesson)
  }

  create = async (request: Request, response: Response): Promise<void> => {
    const { courseId } = request.validated?.params as CourseIdParams
    const body = request.validated?.body as CreateLessonBody
    const lesson = await this.service.create(courseId, body, this.requester(request)!)
    response.location(`/api/courses/${courseId}/lessons/${lesson.id}`)
    sendSuccess(response, lesson, 201)
  }

  update = async (request: Request, response: Response): Promise<void> => {
    const { courseId, lessonId } = request.validated?.params as LessonParams
    const body = request.validated?.body as UpdateLessonBody
    const lesson = await this.service.update(courseId, lessonId, body, this.requester(request)!)
    sendSuccess(response, lesson)
  }

  delete = async (request: Request, response: Response): Promise<void> => {
    const { courseId, lessonId } = request.validated?.params as LessonParams
    await this.service.delete(courseId, lessonId, this.requester(request)!)
    response.status(204).send()
  }

  reorder = async (request: Request, response: Response): Promise<void> => {
    const { courseId } = request.validated?.params as CourseIdParams
    const { lesson_ids } = request.validated?.body as { lesson_ids: string[] }
    sendSuccess(response, await this.service.reorder(courseId, lesson_ids, this.requester(request)!))
  }

  duplicate = async (request: Request, response: Response): Promise<void> => {
    const { courseId, lessonId } = request.validated?.params as LessonParams
    const lesson = await this.service.duplicate(courseId, lessonId, this.requester(request)!)
    response.location(`/api/courses/${courseId}/lessons/${lesson.id}`)
    sendSuccess(response, lesson, 201)
  }

  complete = async (request: Request, response: Response): Promise<void> => {
    const { courseId, lessonId } = request.validated?.params as LessonParams
    const result = await this.service.complete(
      courseId,
      lessonId,
      this.requester(request)!,
    )
    sendSuccess(response, result)
  }
}
