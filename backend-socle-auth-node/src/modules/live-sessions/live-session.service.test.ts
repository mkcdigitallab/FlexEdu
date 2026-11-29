import { describe, expect, it, vi } from 'vitest'
import { Course } from '../courses/course.model.js'
import { NotFoundError, ForbiddenError } from '../../shared/errors.js'
import { LiveSession } from './live-session.model.js'
import { LiveSessionRepository } from './live-session.repository.js'
import { LiveSessionService } from './live-session.service.js'

describe('LiveSessionService', () => {
  it('does not issue a room token to a learner without an active enrollment', async () => {
    const repository = new LiveSessionRepository()
    const session = Object.assign(Object.create(LiveSession.prototype) as LiveSession, {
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
    })
    vi.spyOn(repository, 'findById').mockResolvedValue(session)
    vi.spyOn(repository, 'hasActiveEnrollment').mockResolvedValue(null)
    const service = new LiveSessionService(repository)

    await expect(
      service.createJoinToken(session.id, {
        userId: 'b6f90e5c-b25a-44b9-9bc5-9a686c49eb64',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('does not let a teacher plan a live for another teacher’s course', async () => {
    const repository = new LiveSessionRepository()
    const course = Object.assign(Object.create(Course.prototype) as Course, {
      id: '872e1ea8-748b-4c1c-87ee-d87aa53f58b8',
      teacherId: '1c1c0c3e-83d9-4bf2-aa0d-59ba2771078c',
      title: 'Formation publiée',
      level: 'beginner',
      category: 'Dev',
      status: 'published',
      publishedAt: new Date(),
    })
    vi.spyOn(repository, 'findCourse').mockResolvedValue(course)
    const service = new LiveSessionService(repository)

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
})
