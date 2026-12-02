import { describe, expect, it } from 'vitest'
import { parseEngagementEnvelope } from './protocol'

describe('engagement protocol', () => {
  it('accepts a valid versioned pace signal', () => {
    const message = {
      v: 1,
      id: 'a1db2b4a-4f6c-4d2b-8d5d-3c2eab61c1f1',
      ts: '2026-12-02T08:00:00.000Z',
      type: 'engagement.reaction',
      payload: { kind: 'pace', value: 'slower' },
    }

    expect(parseEngagementEnvelope(new TextEncoder().encode(JSON.stringify(message)))).toEqual(message)
  })

  it('ignores unknown message types', () => {
    const message = {
      v: 1,
      id: 'a1db2b4a-4f6c-4d2b-8d5d-3c2eab61c1f1',
      ts: '2026-12-02T08:00:00.000Z',
      type: 'engagement.admin.override',
      payload: {},
    }

    expect(parseEngagementEnvelope(new TextEncoder().encode(JSON.stringify(message)))).toBeNull()
  })

  it('rejects payload fields that are not part of the protocol', () => {
    const message = {
      v: 1,
      id: 'a1db2b4a-4f6c-4d2b-8d5d-3c2eab61c1f1',
      ts: '2026-12-02T08:00:00.000Z',
      type: 'engagement.reaction',
      payload: { kind: 'pace', value: 'slower', participant_name: 'Awa' },
    }

    expect(parseEngagementEnvelope(new TextEncoder().encode(JSON.stringify(message)))).toBeNull()
  })
})
