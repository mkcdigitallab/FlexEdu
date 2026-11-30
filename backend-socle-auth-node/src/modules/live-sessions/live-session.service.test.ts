import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Course } from '../courses/course.model.js'
import { logger } from '../../config/logger.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { NotFoundError, ForbiddenError } from '../../shared/errors.js'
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

  function readVideoGrant(jwt: string) {
    // Le JWT LiveKit contient les permissions de la salle dans le claim « video ».
    const payloadPart = jwt.split('.')[1]
    if (!payloadPart) throw new Error('Le JWT LiveKit du test est invalide.')
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString())
    return payload.video
  }

  it('issues a learner token without publish permission', async () => {
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(
      Object.assign(Object.create(Enrollment.prototype), { id: 'enrollment-1' }),
    )

    const result = await service.createJoinToken(session.id, {
      userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
      role: 'learner',
    })

    const grant = readVideoGrant(result.token)
    expect(result.can_publish).toBe(false)
    expect(grant.canPublish).toBe(false)
    expect(grant.canSubscribe).toBe(true)
    expect(grant.canPublishData).toBe(true)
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
