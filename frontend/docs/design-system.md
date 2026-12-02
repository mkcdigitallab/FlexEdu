# FlexEdu — Design System Afro-Futuriste

## 1. Vision produit
FlexEdu adopte une direction « Afro-Futurisme Tech » : la chaleur des matières, couleurs et rythmes visuels contemporains d'Afrique rencontre la précision d'une interface éducative numérique. L'interface doit être expressive sans distraire de l'apprentissage. Les motifs géométriques sont abstraits, fins et utilisés comme texture, jamais comme illustration folklorisante.

## 2. Principes
- **Clarté pédagogique :** priorité à la lisibilité, aux libellés explicites et à la hiérarchie.
- **Une action principale par zone :** les actions secondaires restent discrètes.
- **Continuité fonctionnelle :** les composants visuels ne changent ni les routes, ni les contrats API, ni les règles métier.
- **Responsive d'abord :** grilles fluides, cibles tactiles confortables, navigation repliée sur petit écran.
- **Accessibilité :** focus visible, contraste, états explicites et respect de `prefers-reduced-motion`.
- **Sobriété :** verre dépoli et motifs en arrière-plan uniquement lorsque la lisibilité reste intacte.

## 3. Palette signature
| Token | Clair | Sombre | Usage |
|---|---|---|---|
| `--bg-0` | `#FAF8F5` | `#0B0F19` | Fond principal sable / obsidienne |
| `--bg-1` | `#F2EDE6` | `#111827` | Fond secondaire |
| `--accent` | `#D95D39` | `#F07850` | Actions et accents terracotta |
| `--accent-strong` | `#B94729` | `#E05A2B` | Boutons principaux |
| `--accent-cyan` | `#B97932` | `#F4A261` | Safran, progression, micro-états |
| `--fg-1` | `#211D1A` | `#F7F2EC` | Texte principal |
| `--surface-1` | blanc translucide | ardoise translucide | Cartes glass |
| `--border` | brun 10 % | sable 10 % | Séparateurs fins |

Les couleurs sémantiques succès, avertissement et erreur restent distinctes de la couleur de marque.

## 4. Typographie
- Titres et données mises en avant : **Space Grotesk Variable**, graisse 600–700.
- Texte courant, formulaires et contenus pédagogiques : **DM Sans Variable**, graisse 400–600.
- Les tailles de titres utilisent `clamp()` pour éviter les ruptures sur mobile.
- Les paragraphes longs privilégient une largeur de lecture modérée et un interlignage généreux.

## 5. Formes, surfaces et profondeur
- Rayons : 10 px (petit), 16 px (contrôle), 22 px (carte), 30 px (conteneur).
- Bento Grid : grilles 12 colonnes sur grand écran, 2 colonnes sur mobile, 1 colonne sur très petit écran.
- Cartes : bordure translucide, fond semi-opaque, ombre douce et flou limité.
- Motif signature : trames diagonales et contours géométriques fins dans les bannières et surfaces décoratives.
- Pas de glassmorphism derrière du texte dense, des tableaux complexes ou les contrôles de saisie.

## 6. Composants et layout
- **AppLayout / Header :** marque, navigation, profil, langue et thème. Le menu mobile devient un panneau repliable.
- **Navigation par rôle :** les liens et routes existants restent déterminés par le routeur et les droits actuels.
- **Dashboard cards :** cartes Bento avec titre, métrique/contenu, description et action explicite.
- **Course cards :** visuel abstrait, métadonnées, titre et action.
- **Forms :** libellés visibles, focus terracotta, erreurs et états disabled conservés.
- **Feedback :** chargement, vide et erreur doivent rester visibles et compréhensibles.
- **Live classroom :** la salle de direct conserve son identité sombre et ses commandes à forte lisibilité.

## 7. Espaces et routes couverts
- **Public :** accueil, catalogue, détail d'un cours, accès et inscription, vérification et erreurs.
- **Apprenant :** tableau de bord, cours inscrits, lecteur, quiz, certificats, profil et salle live.
- **Enseignant :** tableau de bord, création et édition de cours, quiz, sessions live et rapports.
- **Administrateur :** tableau de bord et gestion des utilisateurs.
- **Transversal :** authentification, navigation, préférences, langue, thème et états de chargement.

## 8. Responsive et interactions
- Breakpoints de référence : 900 px, 760 px et 440 px.
- Les grilles passent progressivement de 12 à 6 puis 1–2 colonnes.
- Le menu mobile reste accessible au clavier et se ferme via les actions de navigation existantes.
- Les survols sont courts (180–240 ms), sans déplacement excessif.
- Les barres de progression utilisent une transition de largeur, sans animation obligatoire.
- Toute animation non essentielle est neutralisée avec `prefers-reduced-motion`.

## 9. Périmètre technique
Les changements visuels se limitent aux tokens CSS, à la couche de styles et à cette documentation. Aucun backend, endpoint, payload API, hook métier, schéma de validation, garde de route ou permission ne doit être modifié. Les pages réutilisent leurs données et handlers existants.
