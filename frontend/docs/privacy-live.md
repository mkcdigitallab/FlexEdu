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
Cette première livraison affiche la présence et les pistes LiveKit en temps réel. Les sondes de présence et signaux de rythme sont facultatifs et désactivés par défaut. L'apprenant doit cocher explicitement le consentement avant de les utiliser. Les réponses aux sondes et les signaux de rythme sont agrégés. Les demandes de prise de parole sont nominatives pour permettre au professeur de donner la parole. Aucune analyse d'image, de visage, de voix ou de mouvement n'est réalisée. Les événements sont envoyés via un adaptateur de persistance vers les endpoints d'engagement prévus, qui restent à ajouter côté backend.
