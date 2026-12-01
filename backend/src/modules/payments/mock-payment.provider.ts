import type {
  CheckoutSession,
  CreateCheckoutInput,
  PaymentProvider,
  PaymentWebhookEvent,
} from './payment-provider.js'

/** Fournisseur local de test. Il ne collecte aucun paiement et ne doit jamais être activé en production. */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock' as const

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    return {
      provider: this.name,
      providerReference: `mock_${input.orderId}`,
      checkoutUrl: `mock://checkout/${encodeURIComponent(input.orderId)}`,
      status: 'pending',
    }
  }

  async verifyWebhook(rawBody: Buffer, signature: string | undefined): Promise<PaymentWebhookEvent | null> {
    if (signature !== 'mock-valid') return null
    try {
      const event = JSON.parse(rawBody.toString('utf8')) as PaymentWebhookEvent
      if (!event.eventId || !event.orderId || !event.providerReference) return null
      if (!['pending', 'succeeded', 'failed', 'cancelled'].includes(event.status)) return null
      return event
    } catch {
      return null
    }
  }
}
