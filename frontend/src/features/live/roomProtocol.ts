import { z } from 'zod'

const envelope = {
  v: z.literal(1),
  id: z.string().uuid(),
  ts: z.string().datetime(),
}

const roomEventSchema = z.discriminatedUnion('type', [
  z.object({ ...envelope, type: z.literal('chat.message'), payload: z.object({ text: z.string().trim().min(1).max(1000) }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('reaction'), payload: z.object({ emoji: z.enum(['👍', '👏', '❤️', '💡', '❓', '🚀']) }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('control.screen_share_request'), payload: z.object({}).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('control.screen_share_decision'), payload: z.object({ allowed: z.boolean() }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('control.layout'), payload: z.object({ mode: z.enum(['gallery', 'speaker', 'presentation', 'cinema']) }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('control.spotlight'), payload: z.object({ identity: z.string().min(1).max(128).nullable() }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('control.recording'), payload: z.object({ active: z.boolean() }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('qa.question'), payload: z.object({ question_id: z.string().uuid(), text: z.string().trim().min(1).max(500) }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('qa.vote'), payload: z.object({ question_id: z.string().uuid() }).strict() }).strict(),
  z.object({ ...envelope, type: z.literal('qa.resolve'), payload: z.object({ question_id: z.string().uuid(), resolved: z.boolean() }).strict() }).strict(),
])

export type LiveRoomEvent = z.infer<typeof roomEventSchema>
export type LiveRoomEventType = LiveRoomEvent['type']
export type LiveRoomEventPayload<T extends LiveRoomEventType> = Extract<LiveRoomEvent, { type: T }>['payload']

export function createLiveRoomEvent<T extends LiveRoomEventType>(
  type: T,
  payload: LiveRoomEventPayload<T>,
): Extract<LiveRoomEvent, { type: T }> {
  return {
    v: 1,
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    type,
    payload,
  } as Extract<LiveRoomEvent, { type: T }>
}

export function parseLiveRoomEvent(payload: Uint8Array): LiveRoomEvent | null {
  try {
    const raw: unknown = JSON.parse(new TextDecoder().decode(payload))
    const parsed = roomEventSchema.safeParse(raw)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
