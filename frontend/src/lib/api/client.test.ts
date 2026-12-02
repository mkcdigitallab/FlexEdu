import { describe, expect, it } from 'vitest'
import { tokenStore } from './client'

describe('tokenStore', () => {
  it('keeps the access token in memory and can clear it', () => {
    tokenStore.set('access-test')
    expect(tokenStore.get()).toBe('access-test')
    tokenStore.set(null)
    expect(tokenStore.get()).toBeNull()
  })
})