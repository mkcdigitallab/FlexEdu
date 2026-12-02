# Protocole d'engagement LiveKit — FlexEdu

## Enveloppe

Chaque message publié sur un data channel utilise une enveloppe versionnée :

```json
{
  "v": 1,
  "id": "UUID",
  "ts": "2026-12-02T08:00:00.000Z",
  "type": "engagement.reaction",
  "payload": { "kind": "pace", "value": "slower" }
}
```

Le schéma Zod est défini dans `frontend/src/features/live/engagement/protocol.ts`. Les types et les champs inconnus sont rejetés. Un message invalide est ignoré.

## Types actuellement implémentés

| Type | Émetteur | Destinataire | Données |
| --- | --- | --- | --- |
| `engagement.presence.start` | Professeur | Classe | Défi, options et échéance |
| `engagement.presence.answer` | Apprenant | Professeur uniquement | Identifiant du défi et réponse |
| `engagement.presence.close` | Professeur | Classe | Identifiant du défi |
| `engagement.reaction` | Apprenant | Professeur uniquement | Signal de rythme |
| `engagement.poll.start` | Professeur | Classe | Question et choix |
| `engagement.poll.vote` | Apprenant | Professeur uniquement | Sondage et choix |
| `engagement.poll.close` | Professeur | Classe | Identifiant du sondage |
| `engagement.hand.raise` / `lower` | Apprenant | Professeur uniquement | État de la main |

Les messages apprenant → professeur utilisent `destinationIdentities`. Les messages de contrôle sont acceptés uniquement si les métadonnées LiveKit signées indiquent le rôle `teacher` ou `admin`. Les réponses et signaux apprenant sont acceptés uniquement avec le rôle `learner`.

Les identifiants d'événements reçus sont dédupliqués en mémoire pendant la session. Le professeur persiste les événements reçus sans identité d'apprenant afin de conserver le mode agrégé par défaut.

## Persistance et export

L'adaptateur est dans `frontend/src/features/live/engagement/persistence.ts`.

1. Il tente d'abord les routes backend `POST /live-sessions/:id/engagement/events`, `GET /live-sessions/:id/engagement/report` et `GET /live-sessions/:id/engagement/export`.
2. Si elles sont absentes ou indisponibles, les événements sont conservés en mémoire et dans IndexedDB (`flexedu-live-engagement`).
3. Le rapport local indique explicitement « Historique local seulement ».
4. L'export local génère un CSV. Il ne contient pas d'identité d'apprenant.

Le fallback local n'est pas synchronisé entre appareils et peut être perdu si les données du navigateur sont effacées.

## Limites connues

- Les routes de persistance et de rapport backend ne sont pas encore implémentées.
- Le radar de présence individuel, le calcul fiable des temps de réponse, les défis « maintenir », « code oral » et le score d'attention transparent ne sont pas encore livrés.
- Les sondages et signaux de rythme sont une première version ; les fenêtres glissantes, anti-spam serveur et agrégations robustes restent à faire.
- Le rapport local ne prétend pas mesurer la présence globale ni le taux de réussite : ces statistiques restent indisponibles sans données serveur.
