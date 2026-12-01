import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { CategoryService } from './category.service.js'
export class CategoryController {
  constructor(private readonly service: CategoryService) {}
  list = async (_req: Request, res: Response) => sendSuccess(res, await this.service.list())
  listAdmin = async (_req: Request, res: Response) => sendSuccess(res, await this.service.listAdmin())
  create = async (req: Request, res: Response) => { const item = await this.service.create(req.validated!.body as never); res.location(`/api/categories/${item.id}`); sendSuccess(res, item, 201) }
  update = async (req: Request, res: Response) => { const { id } = req.validated!.params as { id: string }; sendSuccess(res, await this.service.update(id, req.validated!.body as never)) }
  delete = async (req: Request, res: Response) => { const { id } = req.validated!.params as { id: string }; await this.service.delete(id); res.status(204).send() }
}
