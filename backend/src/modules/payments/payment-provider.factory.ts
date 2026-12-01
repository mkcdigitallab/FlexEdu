import { env } from '../../config/env.js'
import { MockPaymentProvider } from './mock-payment.provider.js'
import type { PaymentProvider } from './payment-provider.js'

/** Returns null while payments are disabled. Real adapters must be registered here before activation. */
export function createPaymentProvider(): PaymentProvider | null {
  if (!env.PAYMENTS_ENABLED) return null
  if (env.PAYMENT_PROVIDER === 'mock') return new MockPaymentProvider()
  throw new Error(`Le fournisseur de paiement ${env.PAYMENT_PROVIDER} n'est pas encore intégré.`)
}
