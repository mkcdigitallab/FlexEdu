# FlexEdu Orbit — Design system

## Intention
Une interface de formation claire, calme et énergique. L'identité Orbit utilise les étoiles, orbites et constellations comme métaphores de progression, jamais comme décoration qui gêne la lecture.

## Fondations
- Police de titres : Space Grotesk Variable (auto-hébergée).
- Police de texte : DM Sans Variable (auto-hébergée).
- Couleur d'accent : gamme pervenche inspirée de #7088F0, complétée par un cyan doux.
- Tokens CSS : `src/styles/tokens.css`.
- Styles globaux et composants : `src/styles/global.css`.
- Thème sombre par défaut ; thème clair sélectionnable depuis l'en-tête.

## Règles
- Contraste lisible et texte secondaire jamais trop faible.
- Rayons généreux, bordures fines, transparence discrète.
- Une seule action primaire évidente par zone.
- États chargement, vide et erreur à prévoir pour chaque ressource distante.
- Les animations doivent respecter `prefers-reduced-motion`.
- Les icônes ne remplacent jamais un libellé lorsque l'action n'est pas évidente.
