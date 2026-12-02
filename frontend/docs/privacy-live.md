# Vie privée dans les classes en direct

## Avant l'entrée
Le hall affiche les informations de séance disponibles, la sélection des périphériques et un test de latence vers l'API FlexEdu. Pour un lien invité, les métadonnées ne sont renvoyées qu'après validation de l'invitation ou d'un accès déjà approuvé ; le jeton d'invitation est envoyé dans le corps de la requête, pas dans l'URL. La caméra et le microphone restent coupés lors de l'entrée. Les tests de caméra et de microphone ne démarrent qu'après un clic explicite et leurs pistes sont arrêtées en quittant le hall. Le flou proposé dans le hall ne concerne que l'aperçu local ; il ne modifie pas la vidéo envoyée.

## Commandes de la salle
- Le microphone et la caméra ne s'activent qu'après une action volontaire.
- Le formateur doit confirmer explicitement le démarrage d'un enregistrement audio/vidéo. Le hall et la salle affichent un avis d'enregistrement aux participants ; la commande d'arrêt met à jour cet avis.
- Si l'avis de démarrage ne peut pas être transmis, l'interface tente d'arrêter l'enregistrement par précaution et signale explicitement tout échec de cet arrêt.
- Le partage d'écran d'un apprenant est verrouillé au départ. Le professeur doit l'autoriser côté API, puis l'apprenant doit encore lancer le partage dans son navigateur.
- La salle permet de choisir ou changer les périphériques, de passer entre galerie, intervenant actif, présentation et cinéma, et d'épingler un participant.
- Les messages de contrôle émis par le professeur sont associés à l'identité de son compte issue des données de séance, et non à un champ `role` fourni dans un message.
- Les commandes de salle et le Q&R sont éphémères : ils ne sont pas inclus dans le rapport d'engagement.

## Consentement et signaux pédagogiques
Les sondes, sondages, réactions de rythme et mains levées sont désactivés tant que chaque utilisateur ne les a pas activés. Le consentement peut aussi être retiré dans la salle. Lorsqu'il est retiré, les questions en cours sont fermées et les réponses futures ne sont pas prises en compte sur ce client.

Les réponses aux sondes, sondages et réactions de rythme sont comptées sous forme agrégée, sans nom d'apprenant ajouté aux données du rapport. Les demandes de prise de parole sont nominatives dans la salle afin que le professeur puisse répondre. Si un apprenant retire son consentement, il cesse de recevoir et d'émettre ces signaux ; si le professeur le retire, la sonde et le sondage en cours sont fermés pour la salle. Les notes personnelles restent dans l'état local de la page et ne sont envoyées à personne. Aucun accès à la visibilité des onglets, à l'activité clavier/souris, ni aucune analyse d'image, de visage, de voix ou de mouvement n'est effectué.

Le rapport serveur n'invente pas de présence individuelle ni de taux d'attention/réussite lorsque ces mesures ne sont pas disponibles. L'export CSV contient des agrégats, jamais les identités des apprenants. En cas d'indisponibilité réseau, certains événements d'engagement du professeur peuvent être enregistrés dans IndexedDB sur son appareil ; cette copie n'est pas partagée avec les apprenants ni synchronisée automatiquement.

## Limites fonctionnelles connues
- Le contrôle de débit du chat et des signaux est une protection d'interface par client, pas un quota serveur résistant à un client modifié.
- Les raccourcis `M` et `V` activent/coupent le microphone et la caméra hors des champs de saisie.
- Le flou d'arrière-plan sortant, l'entrée anonyme, le verrouillage de salle, le mute-all, le tableau blanc, les sous-titres, le Picture-in-Picture et le Wake Lock ne sont pas encore pris en charge.
- L'enregistrement de séance peut être commandé par l'API, mais la lecture/relecture et le téléchargement d'un enregistrement ne sont pas encore exposés dans l'interface.
- Les métriques de présence individuelle restent explicitement indisponibles.
