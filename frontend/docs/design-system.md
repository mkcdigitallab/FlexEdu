# FlexEdu Orbit — Design system

## Intention
Une interface de formation claire, calme et énergique. L'identité Orbit utilise les étoiles, orbites et constellations comme métaphores de progression, jamais comme décoration qui gêne la lecture.

## Fondations
- Police de titres : Space Grotesk Variable (auto-hébergée).
- Police de texte : DM Sans Variable (auto-hébergée).
- Palette par défaut : ivoire chaud, vert sauge et touches de laiton ; le thème sombre reste disponible.
- Tokens CSS : `src/styles/tokens.css`.
- Styles globaux et composants : `src/styles/global.css`.
- Thème clair par défaut ; thème sombre sélectionnable depuis l'en-tête.

## Règles
- Contraste lisible et texte secondaire jamais trop faible.
- Rayons généreux, bordures fines, transparence discrète.
- Une seule action primaire évidente par zone.
- États chargement, vide et erreur à prévoir pour chaque ressource distante.
- Les animations doivent respecter `prefers-reduced-motion`.
- Les icônes ne remplacent jamais un libellé lorsque l'action n'est pas évidente.

## Salle de live
- La scène reprend l'identité Orbit avec une grille spatiale discrète, des surfaces en verre et des halos cyan/pervenche.
- Quand la caméra est coupée, chaque participant garde une tuile visible avec ses initiales, son rôle et les états micro/caméra ; la scène ne doit pas paraître vide.
- Le hall de pré-entrée est un espace de préparation : aperçu caméra désactivé par défaut, choix des périphériques, niveau micro, latence API et consentement pédagogique séparés.
- Les modes galerie, intervenant, présentation et cinéma s'adaptent à l'écran ; les états de reconnexion sont visibles et les commandes de disposition restent compréhensibles.
- Le dock reste lisible et utilisable sur mobile, et les animations de statut respectent la réduction des animations.
- Les commandes de disposition ont des libellés, les actions principales ont une cible tactile confortable et les raccourcis Chat/Participants amènent au panneau sur mobile.
- Les notes sont personnelles et locales ; le Q&R et les réactions sont temporaires. Ne pas les présenter comme des données du rapport.
