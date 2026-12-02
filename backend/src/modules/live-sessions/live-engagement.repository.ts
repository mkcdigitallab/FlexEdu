import { UniqueConstraintError } from 'sequelize'
import { LiveSession } from './live-session.model.js'
import { LiveEngagementEvent } from './live-engagement-event.model.js'

export interface CreateLiveEngagementEventRecord {
  liveSessionId: string
  eventId: string
  eventType: string
  payload: Record<string, unknown>
  occurredAt: Date
}

export interface ILiveEngagementRepository {
  findSessionById(id: string): Promise<LiveSession | null>
  createEvent(data: CreateLiveEngagementEventRecord): Promise<boolean>
  listEvents(liveSessionId: string): Promise<LiveEngagementEvent[]>
}

export class LiveEngagementRepository implements ILiveEngagementRepository {
  findSessionById(id: string): Promise<LiveSession | null> {
    return LiveSession.findByPk(id)
  }

  async createEvent(data: CreateLiveEngagementEventRecord): Promise<boolean> {
    try {
      const [, created] = await LiveEngagementEvent.findOrCreate({
        where: {
          liveSessionId: data.liveSessionId,
          eventId: data.eventId,
        },
        defaults: data,
      })
      return created
    } catch (error) {
      if (error instanceof UniqueConstraintError) return false
      throw error
    }
  }

  listEvents(liveSessionId: string): Promise<LiveEngagementEvent[]> {
    return LiveEngagementEvent.findAll({
      where: { liveSessionId },
      order: [['occurredAt', 'ASC'], ['createdAt', 'ASC']],
      limit: 10_000,
    })
  }
}
