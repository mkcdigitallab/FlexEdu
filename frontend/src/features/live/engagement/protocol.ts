import { z } from 'zod'

export const engagementTopics = {
  presence: 'engagement.presence',
  reaction: 'engagement.reaction',
  poll: 'engagement.poll',
  hand: 'engagement.hand',
} as const

const id = z.string().uuid()
const option = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(100),
}).strict()

const envelope = {
  v: z.literal(1),
  id,
  ts: z.string().datetime(),
}

export const engagementEnvelopeSchema = z.discriminatedUnion('type', [
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.start'),
    payload: z.object({
      challengeId: id,
      kind: z.string().min(1).max(40),
      prompt: z.string().min(1).max(160),
      options: z.array(option).min(1).max(6),
      deadline: z.string().datetime(),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.answer'),
    payload: z.object({
      challengeId: id,
      answer: z.string().min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.close'),
    payload: z.object({ challengeId: id }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.reaction'),
    payload: z.object({
      kind: z.literal('pace'),
      value: z.enum(['slower', 'good', 'faster']),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.poll.start'),
    payload: z.object({
      pollId: id,
      question: z.string().min(1).max(160),
      options: z.array(option).min(2).max(4),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.poll.vote'),
    payload: z.object({
      pollId: id,
      optionId: z.string().min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.poll.close'),
    payload: z.object({ pollId: id }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.hand.raise'),
    payload: z.object({}).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.hand.lower'),
    payload: z.object({}).strict(),
  }).strict(),
])

export type EngagementEnvelope = z.infer<typeof engagementEnvelopeSchema>

export function createEngagementEnvelope(
  type: string,
  payload: Record<string, unknown>,
): EngagementEnvelope {
  return engagementEnvelopeSchema.parse({
    v: 1,
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    type,
    payload,
  })
}

export function parseEngagementEnvelope(bytes: Uint8Array): EngagementEnvelope | null {
  try {
    const parsed = engagementEnvelopeSchema.safeParse(
      JSON.parse(new TextDecoder().decode(bytes)),
    )
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
