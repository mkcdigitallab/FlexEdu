import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { TeacherProfileService } from './teacher-profile.service.js'
export class TeacherProfileController {
  constructor(private readonly service: TeacherProfileService) {}
  updateMe = async (request: Request, response: Response) => sendSuccess(response, await this.service.update(request.auth!.userId, request.validated!.body as never))
  show = async (request: Request, response: Response) => sendSuccess(response, await this.service.get(String(request.params.id ?? '')))
}
