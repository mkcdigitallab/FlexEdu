# FlexEdu — plan du système visuel Afro-futuriste

## Intention
Faire évoluer l’interface existante vers une identité « Afro-futurisme tech » chaleureuse et précise : la lumière minérale du sable et de la terre cuite rencontre des surfaces obsidienne, une géométrie discrète et des détails lumineux. La refonte reste une couche de présentation : aucune route, règle métier, interaction, donnée, formulaire, appel API ou contrôle d’accès ne doit être changé.

## Cartographie frontend observée
Le frontend est une application React/TypeScript (Vite, React Router) avec des styles globaux dans `src/styles/tokens.css` et `src/styles/global.css`, un layout partagé dans `src/app/AppLayout.tsx` et des fonctionnalités organisées par domaine sous `src/features/`.

- **Socle public** : accueil, catalogue et détail des cours, pages d’authentification (connexion, inscription, vérification, mot de passe oublié/réinitialisé), accès interdit et page introuvable.
- **Apprenant** : tableau de bord, cours inscrits, lecteur de cours, quiz et tentatives, certificats et vérification, profil.
- **Enseignant** : tableau de bord, création et édition de cours, constructeur de cours/quiz, classes en direct et rapports.
- **Administrateur** : tableau de bord d’administration et gestion des utilisateurs.
- **Expérience transverse** : salle live, navigation responsive, thème/langue et notification de mise à jour PWA.

Les routes sont définies dans `src/app/router.tsx` ; les écrans métier sont déjà associés aux domaines ci-dessus. Les pages existantes et leurs classes CSS sont conservées pour éviter de perturber leurs comportements.

## Système visuel proposé

### Couleurs et thèmes
- Terre cuite signature `#D95D39` pour l’action et la marque, avec une variante profonde `#B9472B` pour les états actifs et les dégradés.
- Sable doux `#FAF8F5` et ivoire chaud pour le thème clair ; encre/obsidienne `#0B0F19` pour le thème sombre et les surfaces de navigation.
- Safran `#F4A261` pour progression, signalétique et micro-accents.
- Neutres chauds à contraste lisible, bordures translucides et couleurs d’état distinctes. Les deux modes clair/sombre restent compatibles avec le ThemeToggle existant.

### Typographie
Conserver les fontes locales déjà installées : Space Grotesk pour les titres et DM Sans pour le contenu et les contrôles. Renforcer la hiérarchie par l’échelle fluide, un interlignage généreux et des graisses lisibles ; aucune dépendance supplémentaire.

### Formes, surfaces et motif
- Cartes et panneaux en grille Bento, rayons cohérents de 16–24 px, traits fins et ombres diffuses.
- Verre dépoli réservé aux barres de navigation, panneaux flottants et surfaces superposées ; surfaces de lecture opaques et calmes.
- Motif géométrique linéaire inspiré de tissages et de tracés orbitaux, utilisé à faible opacité sur les bannières et fonds décoratifs uniquement.
- Composants d’interaction existants (cartes, boutons, champs, états, listes et panneaux live) gardent leur structure et leurs sélecteurs fonctionnels ; les styles les unifient visuellement.

### Mouvement et accessibilité
Transitions courtes sur survol/focus, feedback de progression et skeletons existants ; aucune animation ne doit être nécessaire à la compréhension. Respect de `prefers-reduced-motion`, des états focus visibles, du contraste et des tailles tactiles.

### Mobile-first
Réutiliser le menu mobile déjà présent, conserver ses actions et son routage, renforcer l’apparence tiroir, les espacements tactiles et l’adaptation des grilles. Pas de nouvelle navigation concurrente qui masquerait des fonctionnalités existantes.

## Ordre d’implémentation et vérification
1. Définir les tokens CSS sémantiques pour les deux thèmes et la typographie, sans modifier la configuration fonctionnelle de Tailwind.
2. Ajouter une feuille de finition visuelle centralisée, chargée après les tokens et avant/après les styles existants selon la cascade, pour les surfaces globales, navigation et composants partagés.
3. Couvrir les classes déjà utilisées par les pages publiques, apprenant, enseignant, administrateur, formulaires, catalogues, quiz, cours, reporting et salle live, sans éditer leurs appels API ni leur JSX métier.
4. Vérifier par inspection que routes et composants fonctionnels restent intacts ; exécuter build, typecheck, lint et tests si l’environnement d’exécution est disponible. Signaler toute vérification impossible plutôt que la déclarer réussie.
