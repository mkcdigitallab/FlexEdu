# Protocole LiveKit temps réel

## Enveloppe versionnée
Les messages FlexEdu transportés sur les topics applicatifs utilisent une enveloppe JSON `v: 1`. Chaque événement porte un UUID `id` pour la déduplication et une date ISO `ts`. Le frontend valide les enveloppes et leurs payloads stricts avec Zod avant de traiter les événements.

```json
{ "v": 1, "id": "uuid", "ts": "2026-12-02T00:00:00.000Z", "type": "chat.message", "payload": { "text": "Bonjour" } }
```

Les anciennes charges utiles sans version sont rejetées. Les payloads inconnus, champs supplémentaires, textes hors limites et modes non reconnus sont ignorés.

## Topics et événements implémentés

| Topic | Types | Usage |
| --- | --- | --- |
| `forma-chat` | `chat.message`, `reaction` | Chat texte (1 000 caractères max.) et réactions visibles dans le fil |
| `forma-live-control` | `control.screen_share_request`, `control.screen_share_decision`, `control.layout`, `control.spotlight`, `qa.question`, `qa.vote`, `qa.resolve` | Demandes temporaires, choix d'affichage synchronisé par le formateur et Q&R de la séance |
| `engagement.presence` | `engagement.presence.start`, `.answer`, `.close` | Sonde de compréhension à durée configurable |
| `engagement.reaction` | `engagement.reaction` | Signaux agrégés de rythme (`slower`, `good`, `faster`) |
| `engagement.poll` | `engagement.poll.start`, `.vote`, `.close` | Sondage rapide et résultats agrégés |
| `engagement.hand` | `engagement.hand.raise`, `.lower` | Demande de parole nominative dans la salle |

Les sondes/sondages et leurs réponses ne sont traités qu'après consentement explicite. Le frontend déduplique les événements reçus par identifiant pendant la durée de la connexion. Les messages de chat sont limités à cinq par cinq secondes et les signaux d'engagement à huit par dix secondes, par client.

## Identité et persistance
Le client vérifie les événements de contrôle du formateur à partir de l'identité `teacher.id` renvoyée avec la séance, pas depuis un champ `role` dans la charge utile. Les routes backend restent l'autorité pour la modération, l'enregistrement et l'autorisation de partage d'écran. Les événements Q&R, chat, réactions libres, disposition et mise en avant ne sont pas persistés.

Les événements de sondage/sonde/rythme sont envoyés à l'API de rapport sous forme agrégée par le client du formateur. Le backend valide de nouveau la version et le schéma avec Zod, vérifie le rôle du demandeur et déduplique les identifiants. Le rapport n'expose pas d'identité d'apprenant et marque explicitement les métriques de présence individuelle comme indisponibles.

Les limites de débit actuelles du chat et des signaux sont des garde-fous côté interface. Elles ne constituent pas une limitation serveur contre un client modifié. Les compteurs de votes Q&R sont éphémères et ne sont pas des résultats certifiés.

## Capacités non prises en charge
Les messages versionnés `engagement.pause`, `engagement.focus`, le tableau blanc collaboratif, les sous-titres, l'entrée anonyme et les commandes globales de verrouillage/mute-all ne sont pas implémentés. Ne pas publier ces types avant d'avoir défini leur autorisation serveur, leur durée de conservation et leur expérience de consentement.
