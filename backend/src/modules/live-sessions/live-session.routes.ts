import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import { LiveSessionRepository } from './live-session.repository.js'
import {
  createLiveSessionSchema,
  decideLiveJoinRequestSchema,
  joinLiveSessionSchema,
  liveJoinRequestParamsSchema,
  liveParticipantParamsSchema,
  liveSessionIdSchema,
  muteLiveParticipantSchema,
  previewLiveSessionSchema,
  requestLiveSessionAccessSchema,
  screenSharePermissionSchema,
  updateLiveSessionSchema,
} from './live-session.schema.js'
import { LiveSessionService } from './live-session.service.js'
import { LiveEngagementRepository } from './live-engagement.repository.js'
import { LiveEngagementService } from './live-engagement.service.js'
import { liveEngagementEventSchema } from './live-engagement.schema.js'

const service = new LiveSessionService(new LiveSessionRepository())
const engagementService = new LiveEngagementService(new LiveEngagementRepository())
export const liveSessionRouter = Router()

const requester = (request: Parameters<typeof authenticate>[0]): RequesterContext => ({
  userId: request.auth!.userId,
  name: request.auth!.name,
  role: request.auth!.role,
})

liveSessionRouter.use(authenticate)

liveSessionRouter.post(
  '/:id/engagement/events',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  validateBody(liveEngagementEventSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    const input = request.validated?.body as typeof liveEngagementEventSchema._output
    sendSuccess(response, await engagementService.record(id, input, requester(request)), 201)
  }),
)

liveSessionRouter.get(
  '/:id/engagement/report',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await engagementService.report(id, requester(request)))
  }),
)

liveSessionRouter.get(
  '/mine',
  asyncHandler(async (request, response) => {
    sendSuccess(response, await service.listMine(requester(request)))
  }),
)

liveSessionRouter.post(
  '/:id/preview',
  validateParams(liveSessionIdSchema),
  validateBody(previewLiveSessionSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    const { invite_token: inviteToken } =
      request.validated?.body as typeof previewLiveSessionSchema._output
    sendSuccess(response, await service.getJoinPreview(id, requester(request), inviteToken))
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

liveSessionRouter.post(
  '/:id/share-link',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.createPublicLink(id, requester(request)))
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
  validateBody(joinLiveSessionSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    const input = request.validated?.body as typeof joinLiveSessionSchema._output
    sendSuccess(
      response,
      await service.createJoinToken(id, requester(request), input?.invite_token),
    )
  }),
)

liveSessionRouter.post(
  '/:id/requests',
  validateParams(liveSessionIdSchema),
  validateBody(requestLiveSessionAccessSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    const input = request.validated?.body as typeof requestLiveSessionAccessSchema._output
    sendSuccess(response, await service.requestAccess(id, input.invite_token, requester(request)))
  }),
)

liveSessionRouter.get(
  '/:id/requests/mine',
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.getMyJoinRequest(id, requester(request)))
  }),
)

liveSessionRouter.get(
  '/:id/requests',
  authorize('teacher', 'admin'),
  validateParams(liveSessionIdSchema),
  asyncHandler(async (request, response) => {
    const { id } = request.validated?.params as typeof liveSessionIdSchema._output
    sendSuccess(response, await service.listJoinRequests(id, requester(request)))
  }),
)

liveSessionRouter.patch(
  '/:id/requests/:requestId',
  authorize('teacher', 'admin'),
  validateParams(liveJoinRequestParamsSchema),
  validateBody(decideLiveJoinRequestSchema),
  asyncHandler(async (request, response) => {
    const { id, requestId } = request.validated?.params as typeof liveJoinRequestParamsSchema._output
    const { status } = request.validated?.body as typeof decideLiveJoinRequestSchema._output
    sendSuccess(
      response,
      await service.decideJoinRequest(id, requestId, status, requester(request)),
    )
  }),
)

liveSessionRouter.patch(
  '/:id/participants/:identity/screen-share',
  authorize('teacher', 'admin'),
  validateParams(liveParticipantParamsSchema),
  validateBody(screenSharePermissionSchema),
  asyncHandler(async (request, response) => {
    const { id, identity } = request.validated?.params as typeof liveParticipantParamsSchema._output
    const { allowed } = request.validated?.body as typeof screenSharePermissionSchema._output
    sendSuccess(response, await service.setScreenSharePermission(id, identity, allowed, requester(request)))
  }),
)

liveSessionRouter.patch(
  '/:id/participants/:identity/mute',
  authorize('teacher', 'admin'),
  validateParams(liveParticipantParamsSchema),
  validateBody(muteLiveParticipantSchema),
  asyncHandler(async (request, response) => {
    const { id, identity } = request.validated?.params as typeof liveParticipantParamsSchema._output
    const { track_sid: trackSid } = request.validated?.body as typeof muteLiveParticipantSchema._output
    sendSuccess(response, await service.muteParticipant(id, identity, trackSid, requester(request)))
  }),
)

liveSessionRouter.delete(
  '/:id/participants/:identity',
  authorize('teacher', 'admin'),
  validateParams(liveParticipantParamsSchema),
  asyncHandler(async (request, response) => {
    const { id, identity } = request.validated?.params as typeof liveParticipantParamsSchema._output
    sendSuccess(response, await service.removeParticipant(id, identity, requester(request)))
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
