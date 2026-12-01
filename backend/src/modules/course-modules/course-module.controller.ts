import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { CourseModuleService } from './course-module.service.js'

export class CourseModuleController {
  constructor(private readonly service: CourseModuleService) {}
  private requester(request: Request): RequesterContext | undefined { return request.auth ? { userId: request.auth.userId, role: request.auth.role } : undefined }
  list = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; sendSuccess(res, await this.service.list(courseId, this.requester(req))) }
  curriculum = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; sendSuccess(res, await this.service.curriculum(courseId, this.requester(req))) }
  create = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; const item = await this.service.create(courseId, req.validated!.body as never, this.requester(req)!); res.location(`/api/courses/${courseId}/modules/${item.id}`); sendSuccess(res, item, 201) }
  update = async (req: Request, res: Response) => { const { courseId, moduleId } = req.validated!.params as { courseId: string; moduleId: string }; sendSuccess(res, await this.service.update(courseId, moduleId, req.validated!.body as never, this.requester(req)!)) }
  delete = async (req: Request, res: Response) => { const { courseId, moduleId } = req.validated!.params as { courseId: string; moduleId: string }; await this.service.delete(courseId, moduleId, this.requester(req)!); res.status(204).send() }
  reorder = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; const { module_ids } = req.validated!.body as { module_ids: string[] }; sendSuccess(res, await this.service.reorder(courseId, module_ids, this.requester(req)!)) }
}
