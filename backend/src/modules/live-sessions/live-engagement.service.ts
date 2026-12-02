import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { LiveEngagementEventInput } from './live-engagement.schema.js'
import type { ILiveEngagementRepository } from './live-engagement.repository.js'

const paceLabels: Record<string, string> = {
  slower: '🐢 Ralentir',
  good: '👌 Le rythme convient',
  faster: '⚡ Accélérer',
}

export class LiveEngagementService {
  constructor(private readonly repository: ILiveEngagementRepository) {}

  async record(
    liveSessionId: string,
    input: LiveEngagementEventInput,
    requester: RequesterContext,
  ) {
    const session = await this.repository.findSessionById(liveSessionId)
    if (!session) throw new NotFoundError('Classe en direct introuvable.')
    this.assertManager(session.teacherId, requester)
    if (session.status !== 'live') {
      throw new ConflictError('Les événements ne peuvent être enregistrés que pendant un live.')
    }

    const stored = await this.repository.createEvent({
      liveSessionId,
      eventId: input.id,
      eventType: input.type,
      payload: input.payload as unknown as Record<string, unknown>,
      occurredAt: new Date(input.ts),
    })

    return { stored, duplicate: !stored }
  }

  async report(liveSessionId: string, requester: RequesterContext) {
    const session = await this.repository.findSessionById(liveSessionId)
    if (!session) throw new NotFoundError('Classe en direct introuvable.')
    this.assertManager(session.teacherId, requester)

    const events = await this.repository.listEvents(liveSessionId)
    const count = (type: string) => events.filter((event) => event.eventType === type).length
    const pace = Object.entries(paceLabels).map(([value, label]) => ({
      label,
      count: events.filter(
        (event) =>
          event.eventType === 'engagement.reaction' &&
          event.payload.value === value,
      ).length,
    }))

    const polls = events
      .filter((event) => event.eventType === 'engagement.poll.start')
      .map((event) => {
        const pollId = String(event.payload.pollId ?? '')
        const options = Array.isArray(event.payload.options)
          ? event.payload.options as { id: string; label: string }[]
          : []
        return {
          question: String(event.payload.question ?? 'Sondage'),
          options: options.map((option) => ({
            label: option.label,
            count: events.filter(
              (candidate) =>
                candidate.eventType === 'engagement.poll.vote' &&
                candidate.payload.pollId === pollId &&
                candidate.payload.optionId === option.id,
            ).length,
          })),
        }
      })

    return {
      session: {
        title: session.title,
        starts_at: session.startsAt,
        duration_minutes: session.durationMinutes,
      },
      attendance: {
        joined: 0,
        registered: 0,
        average_presence_percent: 0,
      },
      attendance_available: false,
      response_metrics_available: false,
      engagement: {
        response_rate: 0,
        correct_rate: 0,
        pace,
        reactions: [
          { label: 'Vérifications de présence', count: count('engagement.presence.start') },
          { label: 'Réponses reçues', count: count('engagement.presence.answer') },
          { label: 'Mains levées', count: count('engagement.hand.raise') },
        ],
        polls,
      },
      generated_at: new Date().toISOString(),
      local_only: false,
    }
  }

  private assertManager(teacherId: string, requester: RequesterContext): void {
    const isOwner = requester.role === 'teacher' && teacherId === requester.userId
    if (requester.role !== 'admin' && !isOwner) {
      throw new ForbiddenError('Seul le professeur de cette classe ou un administrateur peut consulter ces données.')
    }
  }
}
