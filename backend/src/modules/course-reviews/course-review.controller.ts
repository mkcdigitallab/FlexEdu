import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { CourseReviewService } from './course-review.service.js'
import type { listReviewModerationSchema } from './course-review.schema.js'
export class CourseReviewController {
  constructor(private readonly service: CourseReviewService) {}
  private requester(req: Request): RequesterContext { return { userId: req.auth!.userId, role: req.auth!.role } }
  list = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; const { page, per_page } = req.validated!.query as { page: number; per_page: number }; const result = await this.service.list(courseId, page, per_page); sendSuccess(res, result.items, 200, result.pagination) }
  listForModeration = async (req: Request, res: Response) => { const { page, per_page, status } = req.validated!.query as { page: number; per_page: number; status: 'pending' | 'approved' | 'all' }; const result = await this.service.listForModeration(page, per_page, status); sendSuccess(res, result.items, 200, result.pagination) }
  create = async (req: Request, res: Response) => { const { courseId } = req.validated!.params as { courseId: string }; const review = await this.service.create(courseId, req.validated!.body as never, this.requester(req)); res.location(`/api/reviews/${review.id}`); sendSuccess(res, review, 201) }
  update = async (req: Request, res: Response) => { const { reviewId } = req.validated!.params as { reviewId: string }; sendSuccess(res, await this.service.update(reviewId, req.validated!.body as never, this.requester(req))) }
  moderate = async (req: Request, res: Response) => { const { reviewId } = req.validated!.params as { reviewId: string }; const { is_approved } = req.validated!.body as { is_approved: boolean }; sendSuccess(res, await this.service.moderate(reviewId, is_approved)) }
  delete = async (req: Request, res: Response) => { const { reviewId } = req.validated!.params as { reviewId: string }; await this.service.delete(reviewId, this.requester(req)); res.status(204).send() }
}
