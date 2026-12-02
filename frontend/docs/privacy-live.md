# Vie privée dans les classes en direct

## Avant l'entrée
La salle affiche un écran de pré-entrée qui explique les commandes. La caméra et le microphone sont désactivés par défaut. Le navigateur ne reçoit aucune demande d'accès à ces périphériques avant une action explicite de l'utilisateur.

## Commandes
- Le microphone et la caméra ne s'activent qu'après un clic volontaire.
- Le partage d'écran d'un apprenant est verrouillé au départ.
- L'apprenant demande l'autorisation ; le formateur l'accorde ou la refuse.
- L'activation effective du partage reste une action séparée de l'apprenant afin de déclencher la permission native du navigateur.
- Le formateur peut gérer les demandes et couper/retirer des participants via les endpoints autorisés du backend.

## Limites actuelles
Cette première livraison affiche la présence et les pistes LiveKit en temps réel. Le consentement détaillé sur les signaux d'engagement, les exports et les durées de conservation doivent être livrés avec la phase d'engagement et les endpoints backend correspondants.
