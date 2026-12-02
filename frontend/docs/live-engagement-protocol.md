# Protocole d'engagement LiveKit — préparation

Les messages temps réel de FlexEdu utilisent des topics distincts et des charges utiles JSON versionnées. Les événements de contrôle doivent être émis par l'identité du formateur vérifiée côté serveur ; le client ne doit jamais faire confiance à un champ `role` contenu dans un message.

## Topics prévus
- `engagement.presence.start`
- `engagement.presence.answer`
- `engagement.presence.close`
- `engagement.reaction`
- `engagement.hand`
- `engagement.poll.*`
- `engagement.pause`
- `engagement.focus`

## Enveloppe
```json
{ "v": 1, "id": "uuid", "ts": "2026-12-02T00:00:00.000Z", "type": "event", "payload": {} }
```

## État d'implémentation
La salle de base utilise actuellement `forma-live-control` pour la demande et la décision de partage d'écran et `forma-chat` pour les messages de chat. Le protocole d'engagement complet (sondes, sondages, rythme, persistance et rapports) reste à implémenter avec validation Zod et les routes backend prévues.
