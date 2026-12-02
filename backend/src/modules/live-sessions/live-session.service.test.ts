import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { Course } from '../courses/course.model.js'
import { logger } from '../../config/logger.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { NotFoundError, ForbiddenError } from '../../shared/errors.js'
import { LiveJoinRequest } from './live-join-request.model.js'
import { LiveSession } from './live-session.model.js'
import { LiveSessionRepository } from './live-session.repository.js'
import { LiveSessionService } from './live-session.service.js'

vi.mock('../../config/env.js', () => ({
  env: {
    LIVEKIT_URL: 'wss://livekit.example.test',
    LIVEKIT_API_KEY: 'test-api-key',
    LIVEKIT_API_SECRET: 'test-api-secret-that-is-long-enough',
  },
}))

describe('LiveSessionService', () => {
  let repository: LiveSessionRepository
  let session: LiveSession
  let service: LiveSessionService

  beforeEach(() => {
    repository = new LiveSessionRepository()
    session = Object.assign(Object.create(LiveSession.prototype), {
      id: '7d3cb68b-5cad-4a14-9577-b08eab2b9979',
      courseId: '872e1ea8-748b-4c1c-87ee-d87aa53f58b8',
      teacherId: '1c1c0c3e-83d9-4bf2-aa0d-59ba2771078c',
      title: 'Cours en direct',
      startsAt: new Date(),
      durationMinutes: 60,
      status: 'live',
      roomName: 'forma-test-room',
      egressId: null,
      recordingKey: null,
      recordingStatus: 'idle',
      toSafeJSON: () => ({ id: '7d3cb68b-5cad-4a14-9577-b08eab2b9979' }),
    })
    vi.spyOn(repository, 'findById').mockResolvedValue(session)
    service = new LiveSessionService(repository)
  })

  it('lets an authenticated guest join directly with a valid public link', async () => {
    session.accessMode = 'public'
    session.publicTokenHash = createHash('sha256').update('public-invite-token').digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)

    const result = await service.createJoinToken(
      session.id,
      { userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', role: 'learner' },
      'public-invite-token',
    )

    expect(result.can_publish).toBe(true)
    expect(readVideoGrant(result.token).canPublish).toBe(true)
    expect(readVideoGrant(result.token).canPublishSources).toHaveLength(2)
  })

  it('returns a safe pre-join preview only to an authorized invitee', async () => {
    session.accessMode = 'public'
    const inviteToken = 'public-invite-token-with-enough-length-123'
    session.publicTokenHash = createHash('sha256').update(inviteToken).digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    const guest = { userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', role: 'learner' as const }

    await expect(service.getJoinPreview(session.id, guest, inviteToken)).resolves.toEqual({
      id: session.id,
      access: { requires_request: false, request_status: null },
    })
    await expect(service.getJoinPreview(session.id, guest, 'invalid-invite-token-123456789')).rejects.toMatchObject({
      status: 404,
    })
  })

  it('marks public waiting links for approval, but lets enrolled learners join directly', async () => {
    session.accessMode = 'public_waiting'
    const inviteToken = 'waiting-invite-token-with-enough-length-123'
    session.publicTokenHash = createHash('sha256').update(inviteToken).digest('hex')
    const hasActiveEnrollment = vi.spyOn(repository, 'hasActiveEnrollment')
    const findJoinRequest = vi.spyOn(repository, 'findJoinRequest').mockResolvedValue(null)
    const learner = {
      userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      role: 'learner' as const,
    }

    hasActiveEnrollment.mockResolvedValue(null)
    await expect(service.getJoinPreview(session.id, learner, inviteToken)).resolves.toMatchObject({
      access: { requires_request: true, request_status: null },
    })

    hasActiveEnrollment.mockResolvedValue(Object.create(Enrollment.prototype))
    await expect(service.getJoinPreview(session.id, learner, inviteToken)).resolves.toMatchObject({
      access: { requires_request: false, request_status: null },
    })
    expect(findJoinRequest).toHaveBeenCalledTimes(1)
  })

  it('shows an accepted waiting-room request as direct access', async () => {
    session.accessMode = 'public_waiting'
    const inviteToken = 'waiting-invite-token-with-enough-length-123'
    session.publicTokenHash = createHash('sha256').update(inviteToken).digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    vi.spyOn(repository, 'findJoinRequest').mockResolvedValue(
      Object.assign(Object.create(LiveJoinRequest.prototype), { status: 'accepted' }),
    )

    await expect(
      service.getJoinPreview(
        session.id,
        { userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', role: 'learner' },
        inviteToken,
      ),
    ).resolves.toMatchObject({
      access: { requires_request: false, request_status: 'accepted' },
    })
  })

  it('does not offer another request after a waiting-room request was rejected', async () => {
    session.accessMode = 'public_waiting'
    const inviteToken = 'waiting-invite-token-with-enough-length-123'
    session.publicTokenHash = createHash('sha256').update(inviteToken).digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    vi.spyOn(repository, 'findJoinRequest').mockResolvedValue(
      Object.assign(Object.create(LiveJoinRequest.prototype), { status: 'rejected' }),
    )

    await expect(
      service.getJoinPreview(
        session.id,
        { userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', role: 'learner' },
        inviteToken,
      ),
    ).resolves.toMatchObject({
      access: { requires_request: false, request_status: 'rejected' },
    })
  })

  it('allows the session owner to remove a participant and revoke their LiveKit token', async () => {
    const removeParticipant = vi.fn().mockResolvedValue(undefined)
    const moderatedService = new LiveSessionService(repository, () => ({
      deleteRoom: vi.fn().mockResolvedValue(undefined),
      getParticipant: vi.fn().mockResolvedValue({ tracks: [{ sid: 'TR_AUDIO_1' }] }),
      mutePublishedTrack: vi.fn().mockResolvedValue(undefined),
      removeParticipant,
    }))

    const result = await moderatedService.removeParticipant(
      session.id,
      'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      { userId: session.teacherId, role: 'teacher', name: 'Awa Ndiaye' },
    )

    expect(result.removed).toBe(true)
    expect(removeParticipant).toHaveBeenCalledWith(
      session.roomName,
      'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      expect.objectContaining({ revokeTokenTs: expect.anything() }),
    )
    expect(typeof removeParticipant.mock.calls[0]?.[2]?.revokeTokenTs).toBe('bigint')
  })

  it('lets the session owner mute an audio track published by another participant', async () => {
    const getParticipant = vi.fn().mockResolvedValue({ tracks: [{ sid: 'TR_AUDIO_1' }] })
    const mutePublishedTrack = vi.fn().mockResolvedValue(undefined)
    const moderationService = new LiveSessionService(repository, () => ({
      deleteRoom: vi.fn().mockResolvedValue(undefined),
      getParticipant,
      mutePublishedTrack,
      removeParticipant: vi.fn().mockResolvedValue(undefined),
    }))

    const result = await moderationService.muteParticipant(
      session.id,
      'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      'TR_AUDIO_1',
      { userId: session.teacherId, role: 'teacher' },
    )

    expect(result.muted).toBe(true)
    expect(getParticipant).toHaveBeenCalledWith(session.roomName, 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64')
    expect(mutePublishedTrack).toHaveBeenCalledWith(session.roomName, 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', 'TR_AUDIO_1', true)
  })

  it('lets the session owner grant screen sharing without opening moderation to learners', async () => {
    const updateParticipant = vi.fn(async (_room: string, _identity: string, _metadata?: string, _permission?: { canPublish?: boolean; canPublishSources?: unknown[] }) => undefined)
    const getParticipant = vi.fn().mockResolvedValue({ tracks: [], metadata: JSON.stringify({ role: 'learner' }) })
    const permissionService = new LiveSessionService(repository, () => ({
      deleteRoom: vi.fn().mockResolvedValue(undefined),
      getParticipant,
      updateParticipant,
    }))

    const result = await permissionService.setScreenSharePermission(
      session.id,
      'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      true,
      { userId: session.teacherId, role: 'teacher' },
    )

    expect(result.screen_share_allowed).toBe(true)
    expect(updateParticipant).toHaveBeenCalledOnce()
    expect(updateParticipant.mock.calls[0]?.[3]).toMatchObject({ canPublish: true })
    expect(updateParticipant.mock.calls[0]?.[3]?.canPublishSources).toHaveLength(4)
  })

  it('does not allow a teacher to remove themselves', async () => {
    await expect(
      service.removeParticipant(session.id, session.teacherId, {
        userId: session.teacherId,
        role: 'teacher',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('creates a hashed public invitation link for the owning teacher', async () => {
    session.accessMode = 'public'
    vi.spyOn(session, 'save').mockResolvedValue(session)

    const result = await service.createPublicLink(session.id, {
      userId: session.teacherId,
      role: 'teacher',
    })

    expect(result.invite_token).toHaveLength(43)
    expect(session.publicTokenHash).toBe(
      createHash('sha256').update(result.invite_token).digest('hex'),
    )
    expect(session.publicTokenHash).not.toBe(result.invite_token)
  })

  it('does not let a non-enrolled learner join a public session without its link', async () => {
    session.accessMode = 'public'
    session.publicTokenHash = createHash('sha256').update('public-invite-token').digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)

    await expect(
      service.createJoinToken(session.id, {
        userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('requires an accepted waiting-room request before issuing a token', async () => {
    session.accessMode = 'public_waiting'
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    const findJoinRequest = vi.spyOn(repository, 'findJoinRequest')
    findJoinRequest.mockResolvedValue(
      Object.assign(Object.create(Object.getPrototypeOf(session)), {
        id: 'request-1',
        liveSessionId: session.id,
        userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
        status: 'pending',
      }),
    )
    const requester = {
      userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      role: 'learner' as const,
    }

    await expect(service.createJoinToken(session.id, requester)).rejects.toBeInstanceOf(
      NotFoundError,
    )

    findJoinRequest.mockResolvedValue(
      Object.assign(Object.create(Object.getPrototypeOf(session)), {
        id: 'request-1',
        liveSessionId: session.id,
        userId: requester.userId,
        status: 'accepted',
      }),
    )
    const result = await service.createJoinToken(session.id, requester)
    expect(result.can_publish).toBe(true)
    expect(readVideoGrant(result.token).canPublish).toBe(true)
    expect(readVideoGrant(result.token).canPublishSources).toHaveLength(2)
  })

  it('creates a waiting-room request only after validating the public invite', async () => {
    session.accessMode = 'public_waiting'
    session.publicTokenHash = createHash('sha256').update('public-invite-token').digest('hex')
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    const joinRequest = Object.assign(Object.create(LiveJoinRequest.prototype), {
      id: 'request-1',
      status: 'pending',
      toSafeJSON: () => ({ id: 'request-1', status: 'pending' }),
    })
    const findOrCreateJoinRequest = vi
      .spyOn(repository, 'findOrCreateJoinRequest')
      .mockResolvedValue(joinRequest)
    const requester = {
      userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      role: 'learner' as const,
    }

    const result = await service.requestAccess(session.id, 'public-invite-token', requester)

    expect(result.status).toBe('pending')
    expect(findOrCreateJoinRequest).toHaveBeenCalledWith(session.id, requester.userId)
    await expect(
      service.requestAccess(session.id, 'incorrect-public-link-token', requester),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('allows only the session teacher to process a waiting-room request', async () => {
    session.accessMode = 'public_waiting'
    const joinRequest = Object.assign(Object.create(LiveJoinRequest.prototype), {
      id: 'request-1',
      liveSessionId: session.id,
      status: 'pending',
      toSafeJSON: () => ({ id: 'request-1', status: 'accepted' }),
    })
    vi.spyOn(repository, 'findJoinRequestById').mockResolvedValue(joinRequest)
    const decideJoinRequest = vi
      .spyOn(repository, 'decideJoinRequest')
      .mockResolvedValue(true)

    await service.decideJoinRequest(session.id, joinRequest.id, 'accepted', {
      userId: session.teacherId,
      role: 'teacher',
    })

    expect(decideJoinRequest).toHaveBeenCalledWith(
      joinRequest.id,
      session.id,
      'accepted',
    )
  })

  function readVideoGrant(jwt: string) {
    // Le JWT LiveKit contient les permissions de la salle dans le claim « video ».
    const payloadPart = jwt.split('.')[1]
    if (!payloadPart) throw new Error('Le JWT LiveKit du test est invalide.')
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString())
    return payload.video
  }

  it('issues a learner token with microphone and camera permission only', async () => {
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(
      Object.assign(Object.create(Enrollment.prototype), { id: 'enrollment-1' }),
    )

    const result = await service.createJoinToken(session.id, {
      userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      role: 'learner',
    })

    const grant = readVideoGrant(result.token)
    expect(result.can_publish).toBe(true)
    expect(grant.canPublish).toBe(true)
    expect(grant.canPublishSources).toHaveLength(2)
    expect(grant.canSubscribe).toBe(true)
    expect(grant.canPublishData).toBe(true)
  })

  it('includes the authenticated display name and role in the LiveKit participant token', async () => {
    const result = await service.createJoinToken(session.id, {
      userId: session.teacherId,
      name: 'Awa Ndiaye',
      role: 'teacher',
    })

    const encodedPayload = result.token.split('.')[1]
    expect(encodedPayload).toBeTruthy()
    const payload = JSON.parse(Buffer.from(encodedPayload ?? '', 'base64url').toString())
    expect(payload.name).toBe('Awa Ndiaye')
    expect(JSON.parse(payload.metadata)).toEqual({ role: 'teacher' })
  })

  it('issues a course teacher token with publish permission', async () => {
    const result = await service.createJoinToken(session.id, {
      userId: session.teacherId,
      role: 'teacher',
    })

    const grant = readVideoGrant(result.token)
    expect(result.can_publish).toBe(true)
    expect(grant.canPublish).toBe(true)
    expect(grant.canSubscribe).toBe(true)
    expect(grant.canPublishData).toBe(true)
  })

  it('does not issue a room token to a learner without an active enrollment', async () => {
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)

    await expect(
      service.createJoinToken(session.id, {
        userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('does not let a teacher plan a live for another teacher’s course', async () => {
    const course = Object.assign(Object.create(Course.prototype), {
      id: session.courseId,
      teacherId: session.teacherId,
      title: 'Formation publiée',
      level: 'beginner',
      category: 'Dev',
      status: 'published',
      publishedAt: new Date(),
    })
    vi.spyOn(repository, 'findCourse').mockResolvedValue(course)

    await expect(
      service.create(
        {
          course_id: course.id,
          title: 'Séance questions-réponses',
          starts_at: new Date(Date.now() + 60_000).toISOString(),
          duration_minutes: 60,
          access_mode: 'course',
        },
        { userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64', role: 'teacher' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('marks the session as ended and closes its LiveKit room', async () => {
    const operations: string[] = []
    const save = vi.spyOn(session, 'save').mockImplementation(async () => {
      operations.push('save')
      return session
    })
    const deleteRoom = vi.fn().mockImplementation(async () => {
      operations.push('delete-room')
      return {}
    })
    const createRoomServiceClient = vi.fn(() => ({ deleteRoom }))
    service = new LiveSessionService(repository, createRoomServiceClient)

    await service.end(session.id, { userId: session.teacherId, role: 'teacher' })

    expect(session.status).toBe('ended')
    expect(save).toHaveBeenCalledOnce()
    expect(deleteRoom).toHaveBeenCalledWith(session.roomName)
    expect(operations).toEqual(['save', 'delete-room'])
  })

  it('keeps the session ended when the LiveKit room no longer exists', async () => {
    vi.spyOn(session, 'save').mockResolvedValue(session)
    const deleteRoom = vi.fn().mockRejectedValue(new Error('room not found'))
    service = new LiveSessionService(repository, () => ({ deleteRoom }))

    await expect(
      service.end(session.id, { userId: session.teacherId, role: 'teacher' }),
    ).resolves.toEqual({ id: session.id })

    expect(session.status).toBe('ended')
    expect(deleteRoom).toHaveBeenCalledWith(session.roomName)
  })

  it('logs other LiveKit room-closing errors without undoing the ended status', async () => {
    vi.spyOn(session, 'save').mockResolvedValue(session)
    const deleteRoom = vi.fn().mockRejectedValue(new Error('LiveKit unavailable'))
    const logError = vi.spyOn(logger, 'error').mockImplementation(() => undefined)
    service = new LiveSessionService(repository, () => ({ deleteRoom }))

    await expect(
      service.end(session.id, { userId: session.teacherId, role: 'teacher' }),
    ).resolves.toEqual({ id: session.id })

    expect(session.status).toBe('ended')
    expect(logError).toHaveBeenCalledOnce()
  })
})
