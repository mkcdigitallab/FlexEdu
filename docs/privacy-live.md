# Vie privée pendant les classes en direct

## Avant de rejoindre

- La caméra et le microphone restent désactivés après la connexion à la salle.
- L'apprenant doit utiliser explicitement les commandes de la salle pour activer son microphone ou sa caméra.
- Le partage d'écran d'un apprenant commence par une demande ; le professeur doit l'autoriser. Le backend LiveKit modifie ensuite les sources publiables.
- Les signaux d'engagement sont facultatifs et désactivés par défaut dans l'écran de pré-connexion.

## Ce que le professeur peut voir

Lorsque l'apprenant active les signaux facultatifs :
- les réponses aux sondes de présence ;
- les signaux de rythme et les votes aux sondages, présentés en agrégats ;
- la main levée, qui est nominative afin que le professeur puisse donner la parole.

Les réponses et les signaux individuels sont envoyés au professeur uniquement, pas aux autres apprenants. Le rapport local ne stocke pas l'identité de l'apprenant dans les événements.

## Ce qui n'est pas collecté

La version actuelle ne lit pas le contenu des autres onglets, ne capture pas l'écran pour mesurer l'attention et ne fait aucune analyse biométrique. La visibilité de l'onglet et un score d'attention ne sont pas implémentés.

## Enregistrement

L'enregistrement est déclenché manuellement par un professeur ou un administrateur depuis la salle. Les paramètres et secrets de stockage restent côté backend ; aucune clé privée ne doit être exposée dans le frontend.

## Conservation

Quand les routes de rapport backend ne sont pas disponibles, les événements sont stockés dans IndexedDB sur l'appareil du professeur, avec une copie mémoire pendant la session. Ils ne sont pas synchronisés avec un autre appareil. L'export local est un CSV. Effacer les données du navigateur supprime cette copie locale.

La durée de conservation serveur, l'export des données personnelles et leur suppression devront être définis avec les futures routes backend avant d'activer une persistance centralisée.
