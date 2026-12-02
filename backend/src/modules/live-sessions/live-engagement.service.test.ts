import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LiveSession } from './live-session.model.js'
import type { ILiveEngagementRepository } from './live-engagement.repository.js'
import { LiveEngagementService } from './live-engagement.service.js'
import type { LiveEngagementEventInput } from './live-engagement.schema.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { LiveEngagementEvent } from './live-engagement-event.model.js'

describe('LiveEngagementService', () => {
  const teacherId = randomUUID()
  const sessionId = randomUUID()
  const session = {
    id: sessionId,
    teacherId,
    title: 'Cours en direct',
    startsAt: new Date('2026-12-02T08:00:00.000Z'),
    durationMinutes: 45,
    status: 'live',
  } as LiveSession

  let repository: ILiveEngagementRepository
  let service: LiveEngagementService
  const teacher: RequesterContext = { userId: teacherId, role: 'teacher' }

  beforeEach(() => {
    repository = {
      findSessionById: vi.fn(async () => session),
      createEvent: vi.fn(async () => true),
      listEvents: vi.fn(async () => []),
    }
    service = new LiveEngagementService(repository)
  })

  it('persists a valid event for the owning teacher', async () => {
    const event: LiveEngagementEventInput = {
      v: 1,
      id: randomUUID(),
      ts: new Date().toISOString(),
      type: 'engagement.reaction',
      payload: { kind: 'pace', value: 'slower' },
    }

    await expect(service.record(sessionId, event, teacher)).resolves.toEqual({
      stored: true,
      duplicate: false,
    })
    expect(repository.createEvent).toHaveBeenCalledWith({
      liveSessionId: sessionId,
      eventId: event.id,
      eventType: event.type,
      payload: event.payload,
      occurredAt: new Date(event.ts),
    })
  })

  it('rejects an event from a different teacher', async () => {
    await expect(
      service.record(sessionId, {
        v: 1,
        id: randomUUID(),
        ts: new Date().toISOString(),
        type: 'engagement.reaction',
        payload: { kind: 'pace', value: 'slower' },
      }, { userId: randomUUID(), role: 'teacher' }),
    ).rejects.toMatchObject({ status: 403 })
    expect(repository.createEvent).not.toHaveBeenCalled()
  })

  it('aggregates pace signals and poll votes without exposing learner identities', async () => {
    repository.listEvents = vi.fn(async () => [
      { eventType: 'engagement.reaction', payload: { value: 'slower' } },
      { eventType: 'engagement.reaction', payload: { value: 'slower' } },
      { eventType: 'engagement.poll.start', payload: { pollId: 'poll-1', question: 'Le rythme convient-il ?', options: [{ id: 'yes', label: 'Oui' }] } },
      { eventType: 'engagement.poll.vote', payload: { pollId: 'poll-1', optionId: 'yes' } },
    ] as unknown as LiveEngagementEvent[])

    const report = await service.report(sessionId, teacher)

    expect(report.engagement.pace.find((item) => item.label.includes('Ralentir'))?.count).toBe(2)
    expect(report.engagement.polls[0]?.options[0]?.count).toBe(1)
    expect(report).not.toHaveProperty('participants')
    expect(report.attendance_available).toBe(false)
  })
})
