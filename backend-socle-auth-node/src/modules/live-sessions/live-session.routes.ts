import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import { LiveSessionRepository } from './live-session.repository.js'
import {
  createLiveSessionSchema,
  liveSessionIdSchema,
  updateLiveSessionSchema,
} from './live-session.schema.js'
import { LiveSessionService } from './live-session.service.js'

const service = new LiveSessionService(new LiveSessionRepository())
export const liveSessionRouter = Router()

const requester = (request: Parameters<typeof authenticate>[0]): RequesterContext => ({
  userId: request.auth!.userId,
  role: request.auth!.role,
})

liveSessionRouter.use(authenticate)

liveSessionRouter.get(
  '/mine',
  asyncHandler(async (request, response) => {
    sendSuccess(response, await service.listMine(requester(request)))
  }),
)

liveSessionRouter.post(
  '/',
  authorize('teacher', 'admin'),
  validateBody(createLiveSessionSchema),
  asyncHandler(async (request, response) => {
    const input = request.validated?.body as typeof createLiveSessionSchema._output
    sendSuccess(response, await service.create(input, requester(request)), 201)
  }),
)

liveSessionRouter.patch(
  '/:id',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  validateBody(updateLiveSessionSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    const input = request.validated?.body as typeof updateLiveSessionSchema._output
    sendSuccess(response, await service.update(id, input, requester(request)))
  }),
)

liveSessionRouter.delete(
  '/:id',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.cancel(id, requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/start',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.start(id, requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/end',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.end(id, requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/token',
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.createJoinToken(id, requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/recording/start',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.startRecording(id, requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/recording/stop',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.stopRecording(id, requester(request)))
  }),
)

liveSessionRouter.get(
  '/:id/recording',
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.getRecordingUrl(id, requester(request)))
  }),
)
