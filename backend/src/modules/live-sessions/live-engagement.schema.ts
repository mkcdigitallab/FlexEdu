import { z } from 'zod'

const uuid = z.string().uuid()
const optionSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(100),
}).strict()

const envelope = {
  v: z.literal(1),
  id: uuid,
  ts: z.string().datetime(),
}

export const liveEngagementEventSchema = z.discriminatedUnion('type', [
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.start'),
    payload: z.object({
      challengeId: uuid,
      kind: z.string().min(1).max(40),
      prompt: z.string().min(1).max(160),
      options: z.array(optionSchema).min(1).max(6),
      deadline: z.string().datetime(),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.answer'),
    payload: z.object({
      challengeId: uuid,
      answer: z.string().min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.presence.close'),
    payload: z.object({ challengeId: uuid }).strict(),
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
      pollId: uuid,
      question: z.string().min(1).max(160),
      options: z.array(optionSchema).min(2).max(4),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.poll.vote'),
    payload: z.object({
      pollId: uuid,
      optionId: z.string().min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...envelope,
    type: z.literal('engagement.poll.close'),
    payload: z.object({ pollId: uuid }).strict(),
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
]).refine((event) => JSON.stringify(event.payload).length <= 2048, {
  message: 'La charge utile dépasse la taille autorisée.',
  path: ['payload'],
})

export type LiveEngagementEventInput = z.infer<typeof liveEngagementEventSchema>

export const liveEngagementParamsSchema = z.object({
  id: uuid,
})
