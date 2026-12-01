import { describe, expect, it } from 'vitest'
import { createPaymentProvider } from './payment-provider.factory.js'

describe('createPaymentProvider', () => {
  it('does not instantiate a provider while payments are disabled', () => {
    expect(createPaymentProvider()).toBeNull()
  })
})
