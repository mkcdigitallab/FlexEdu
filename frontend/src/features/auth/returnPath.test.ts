import { describe, expect, it } from 'vitest'
import { getCurrentReturnPath, getSafeReturnPath } from './returnPath'

describe('auth return paths', () => {
  it('preserves search parameters and fragments for protected routes', () => {
    expect(getCurrentReturnPath({
      pathname: '/live/session-123',
      search: '?invite=secret-token',
      hash: '#chat',
    })).toBe('/live/session-123?invite=secret-token#chat')
  })

  it('accepts internal return paths and rejects external destinations', () => {
    expect(getSafeReturnPath({ from: '/live/session-123?invite=secret-token' }))
      .toBe('/live/session-123?invite=secret-token')
    expect(getSafeReturnPath({ from: 'https://example.com' })).toBeUndefined()
    expect(getSafeReturnPath({ from: '//example.com' })).toBeUndefined()
    expect(getSafeReturnPath({ from: '/\\example.com' })).toBeUndefined()
  })
})
