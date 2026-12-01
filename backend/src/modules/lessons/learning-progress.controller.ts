import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { LearningProgressService } from './learning-progress.service.js'
export class LearningProgressController {
  constructor(private readonly service: LearningProgressService) {}
  getCourseProgress = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; sendSuccess(res, await this.service.getCourseProgress(req.auth!.userId, courseId)) }
  savePosition = async (req: Request, res: Response) => { const { courseId, lessonId } = req.validated!.params as { courseId: string; lessonId: string }; const { last_position_seconds } = req.validated!.body as { last_position_seconds: number }; sendSuccess(res, await this.service.savePosition(req.auth!.userId, courseId, lessonId, last_position_seconds)) }
}
