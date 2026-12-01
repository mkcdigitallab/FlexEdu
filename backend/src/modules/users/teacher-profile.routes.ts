import { Router } from 'express'
import { authenticate, authorize, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseRepository } from '../courses/course.repository.js'
import { S3Storage } from '../uploads/s3-storage.js'
import { UserRepository } from './user.repository.js'
import { TeacherProfileController } from './teacher-profile.controller.js'
import { TeacherProfileService } from './teacher-profile.service.js'
import { z } from 'zod'
import { updateTeacherProfileSchema } from './user.schema.js'
const controller = new TeacherProfileController(new TeacherProfileService(new UserRepository(), new CourseRepository(), new S3Storage()))
export const teacherProfileRouter = Router()
teacherProfileRouter.patch('/me/profile', authenticate, requireVerifiedEmail, authorize('teacher'), validateBody(updateTeacherProfileSchema), asyncHandler(controller.updateMe))
teacherProfileRouter.get('/:id', validateParams(z.object({ id: z.string().uuid() })), asyncHandler(controller.show))
