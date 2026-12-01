import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { DashboardService } from './dashboard.service.js'
export class DashboardController {
  constructor(private readonly service: DashboardService) {}
  teacher = async (req: Request, res: Response) => sendSuccess(res, await this.service.teacher(req.auth!.userId))
  admin = async (_req: Request, res: Response) => sendSuccess(res, await this.service.admin())
}
