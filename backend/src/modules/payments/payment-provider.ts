export type PaymentProviderName = 'mock' | 'wave' | 'orange_money' | 'paydunya' | 'cinetpay' | 'stripe'
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'cancelled'

export interface CreateCheckoutInput {
  orderId: string
  amountCents: number
  currency: string
  customerEmail: string
  returnUrl: string
}

export interface CheckoutSession {
  provider: PaymentProviderName
  providerReference: string
  checkoutUrl: string
  status: PaymentStatus
}

export interface PaymentWebhookEvent {
  providerReference: string
  orderId: string
  status: PaymentStatus
  eventId: string
}

/** Contrat commun : un fournisseur réel pourra être branché sans réécrire le service métier. */
export interface PaymentProvider {
  readonly name: PaymentProviderName
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>
  verifyWebhook(rawBody: Buffer, signature: string | undefined): Promise<PaymentWebhookEvent | null>
}
