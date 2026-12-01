import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { LessonResourceService } from './lesson-resource.service.js'
export class LessonResourceController {
  constructor(private readonly service: LessonResourceService) {}
  private requester(req: Request): RequesterContext { return { userId: req.auth!.userId, role: req.auth!.role } }
  presign = async (req: Request, res: Response) => sendSuccess(res, await this.service.presign(req.validated!.body as never, this.requester(req)), 201)
  create = async (req: Request, res: Response) => { const { courseId, lessonId } = req.validated!.params as { courseId: string; lessonId: string }; const item = await this.service.create(courseId, lessonId, req.validated!.body as never, this.requester(req)); res.location(`/api/lesson-resources/${item.id}`); sendSuccess(res, item, 201) }
  list = async (req: Request, res: Response) => { const { courseId, lessonId } = req.validated!.params as { courseId: string; lessonId: string }; sendSuccess(res, await this.service.list(courseId, lessonId, this.requester(req))) }
  delete = async (req: Request, res: Response) => { const { resourceId } = req.validated!.params as { resourceId: string }; await this.service.delete(resourceId, this.requester(req)); res.status(204).send() }
  download = async (req: Request, res: Response) => { const { resourceId } = req.validated!.params as { resourceId: string }; sendSuccess(res, await this.service.download(resourceId, this.requester(req))) }
}
