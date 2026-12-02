import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { sendSuccess } from '../../shared/api-response.js'
import { CertificateRepository } from './certificate.repository.js'
import { CertificateService } from './certificate.service.js'

const service = new CertificateService(new CertificateRepository())
const certificateRouter = Router()
const certificateParamsSchema = z.object({ certificateId: z.string().uuid() })

certificateRouter.get(
  '/me',
  authenticate,
  authorize('learner'),
  asyncHandler(async (request, response) => {
    sendSuccess(response, await service.listMine(request.auth!.userId))
  }),
)

certificateRouter.get(
  '/:certificateId/verify',
  validateParams(certificateParamsSchema),
  asyncHandler(async (request, response) => {
    const { certificateId } = request.validated?.params as z.infer<typeof certificateParamsSchema>
    sendSuccess(response, await service.verify(certificateId))
  }),
)

export { certificateRouter }
