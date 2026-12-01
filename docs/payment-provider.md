# Architecture des paiements

Les paiements sont désactivés par défaut (`PAYMENTS_ENABLED=false`). Le backend expose un contrat TypeScript `PaymentProvider` dans `src/modules/payments/payment-provider.ts` afin que le service métier ne dépende pas d'une API de paiement particulière.

## Contrat

Un fournisseur doit :
- créer une session de paiement à partir d'une commande, d'un montant en centimes, d'une devise et d'une URL de retour ;
- vérifier la signature d'un webhook et normaliser son événement en identifiant fournisseur, commande, statut et identifiant d'événement.

Les statuts normalisés sont `pending`, `succeeded`, `failed` et `cancelled`.

## Fournisseur mock

`MockPaymentProvider` simule une session locale `mock://checkout/...`. Il ne contacte aucun opérateur et ne déplace aucun argent. Le webhook de test n'est accepté qu'avec la signature factice `mock-valid` ; ce mécanisme ne doit jamais être utilisé pour de vrais paiements.

La configuration de production refuse `PAYMENTS_ENABLED=true` avec `PAYMENT_PROVIDER=mock`.

## Fournisseurs réels

Wave, Orange Money via un agrégateur (PayDunya/CinetPay) ou Stripe nécessitent encore :
- une intégration officielle et des secrets gérés côté serveur ;
- une vérification cryptographique des webhooks ;
- l'idempotence persistante des événements ;
- les tables orders/payments/coupons et les transactions associées ;
- des tests contractuels et d'intégration dans un environnement sandbox.

Aucun fournisseur réel n'est encore connecté. Ne présentez pas le mock comme un moyen de paiement disponible pour les utilisateurs.
## Fondations de données

La migration `20261204000200-create-payment-foundation.cjs` ajoute les tables `orders`, `payments` et `coupons`, avec clés d’idempotence, références fournisseur et identifiants d’événement uniques. Les paiements restent désactivés par défaut (`PAYMENTS_ENABLED=false`). Le fournisseur `mock` sert uniquement aux tests et au développement; il ne collecte aucun argent et est refusé en production. Aucun fournisseur Wave, Orange Money, PayDunya, CinetPay ou Stripe n’est encore activé tant que son adaptateur et ses secrets de webhook ne sont pas configurés.
