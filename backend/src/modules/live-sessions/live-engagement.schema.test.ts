import { describe, expect, it } from 'vitest'
import { liveEngagementEventSchema } from './live-engagement.schema.js'

describe('live engagement event schema', () => {
  const base = {
    v: 1,
    id: 'a1db2b4a-4f6c-4d2b-8d5d-3c2eab61c1f1',
    ts: '2026-12-02T08:00:00.000Z',
  }

  it('accepts a valid pace signal', () => {
    expect(liveEngagementEventSchema.safeParse({
      ...base,
      type: 'engagement.reaction',
      payload: { kind: 'pace', value: 'slower' },
    }).success).toBe(true)
  })

  it('rejects unsupported event types', () => {
    expect(liveEngagementEventSchema.safeParse({
      ...base,
      type: 'engagement.admin.override',
      payload: {},
    }).success).toBe(false)
  })

  it('rejects unexpected participant-identifying fields', () => {
    expect(liveEngagementEventSchema.safeParse({
      ...base,
      type: 'engagement.reaction',
      payload: { kind: 'pace', value: 'slower', participant_name: 'Awa' },
    }).success).toBe(false)
  })
})
