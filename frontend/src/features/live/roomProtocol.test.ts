import { describe, expect, it } from 'vitest'
import { createLiveRoomEvent, parseLiveRoomEvent } from './roomProtocol'

describe('live room protocol', () => {
  it('creates and parses versioned chat messages', () => {
    const message = createLiveRoomEvent('chat.message', { text: 'Bonjour à tous' })

    expect(parseLiveRoomEvent(new TextEncoder().encode(JSON.stringify(message)))).toEqual(message)
  })

  it('accepts a versioned teacher control event', () => {
    const message = createLiveRoomEvent('control.recording', { active: true })

    expect(parseLiveRoomEvent(new TextEncoder().encode(JSON.stringify(message)))).toEqual(message)
  })

  it('rejects unknown versions, oversized chat, and untrusted control fields', () => {
    const invalidMessages = [
      { v: 2, id: crypto.randomUUID(), ts: new Date().toISOString(), type: 'chat.message', payload: { text: 'Salut' } },
      { v: 1, id: crypto.randomUUID(), ts: new Date().toISOString(), type: 'chat.message', payload: { text: 'x'.repeat(1001) } },
      { v: 1, id: crypto.randomUUID(), ts: new Date().toISOString(), type: 'control.layout', payload: { mode: 'gallery', teacher: true } },
    ]

    for (const message of invalidMessages) {
      expect(parseLiveRoomEvent(new TextEncoder().encode(JSON.stringify(message)))).toBeNull()
    }
  })
})
