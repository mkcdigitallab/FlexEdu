import { describe, expect, it } from 'vitest'
import { MockPaymentProvider } from './mock-payment.provider.js'

describe('MockPaymentProvider', () => {
  const provider = new MockPaymentProvider()

  it('creates a pending local checkout without processing money', async () => {
    const session = await provider.createCheckout({
      orderId: 'order-123',
      amountCents: 2500,
      currency: 'XOF',
      customerEmail: 'learner@example.test',
      returnUrl: 'http://localhost:5173/payment/return',
    })
    expect(session).toMatchObject({
      provider: 'mock',
      providerReference: 'mock_order-123',
      checkoutUrl: 'mock://checkout/order-123',
      status: 'pending',
    })
  })

  it('rejects unsigned or malformed webhook events', async () => {
    expect(await provider.verifyWebhook(Buffer.from('{}'), undefined)).toBeNull()
    expect(await provider.verifyWebhook(Buffer.from('{'), 'mock-valid')).toBeNull()
  })

  it('accepts a valid test webhook event only with the test signature', async () => {
    const event = {
      eventId: 'evt-1',
      orderId: 'order-123',
      providerReference: 'mock_order-123',
      status: 'succeeded',
    }
    const body = Buffer.from(JSON.stringify(event))
    expect(await provider.verifyWebhook(body, 'invalid')).toBeNull()
    expect(await provider.verifyWebhook(body, 'mock-valid')).toEqual(event)
  })
})
