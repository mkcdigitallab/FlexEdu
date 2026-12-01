import { Router } from 'express'
import { authenticate } from '../../middlewares/authenticate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CertificateController } from './certificate.controller.js'
import { CertificateRepository } from './certificate.repository.js'
import { CertificateService } from './certificate.service.js'

const controller = new CertificateController(new CertificateService(new CertificateRepository()))
export const certificateRouter = Router()
certificateRouter.get('/verify/:code', asyncHandler(controller.verify))
certificateRouter.get('/me', authenticate, asyncHandler(controller.mine))
certificateRouter.get('/:id/download', authenticate, asyncHandler(controller.download))
