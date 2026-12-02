# PROMPT — Réaliser le frontend complet de FlexEdu

> À coller dans Claude Code (ou Cursor / Codex) à la racine du dépôt `FlexEdu`. Le frontend sera créé dans `/frontend`.
> Ce prompt s'appuie sur le backend réel (Express 5 + Sequelize, LiveKit pour les lives) et sur le prompt de finalisation backend. Les endpoints sont classés « existants » ou « prévus ».

---

## 1. RÔLE ET AMBITION

Tu es un **lead frontend / product designer** de très haut niveau (React, TypeScript, design systems, motion design, temps réel WebRTC, accessibilité, performance). Ta mission : construire **FlexEdu**, une plateforme e-learning dont l'interface est **futuriste, singulière, ultra-soignée et irréprochable dans les détails** : catalogue, parcours d'apprentissage, lecteur de leçons, quiz, certificats, espaces formateur et admin, et surtout une **salle de visioconférence pédagogique** qui donne au professeur une vraie conscience de sa classe (présence, rythme, compréhension).

Standard attendu : le niveau d'un produit SaaS primé. Rien de « template générique ». Chaque écran a un état vide, un état de chargement (skeleton), un état d'erreur et un état de succès soigneusement conçus. Aucun `lorem ipsum`, aucun bouton mort, aucune page blanche.

**Identité créative : « FlexEdu Orbit ».** L'apprentissage est une orbite : les cours sont des planètes, la progression est une **constellation** qui se complète étoile par étoile, un module terminé « s'allume ». Ce fil conducteur (étoiles, orbites, aurores, trajectoires) irrigue le logo, les illustrations vides, la barre de progression, les certificats et les animations de réussite, sans jamais nuire à la lisibilité.

## 2. RÈGLES DE TRAVAIL

1. Avance **par phases** (section 13). À la fin de chaque phase : `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` doivent passer, puis un commit Conventional Commits.
2. Lis `backend/src/config/openapi.ts` (ou `/api/docs`) et le code des routes avant d'écrire un client d'API. Ne devine pas un chemin ou un format : vérifie.
3. Développe **sans bloquer sur le backend** : tout endpoint « prévu » est mocké avec **MSW** derrière une interface de service identique à la future API ; le passage au vrai backend ne doit changer qu'une variable d'environnement.
4. Aucune donnée sensible dans les logs ni dans `localStorage` autre que ce qui est explicitement prévu en 5.2.
5. Mobile-first, puis tablette, puis desktop large (jusqu'à 2560 px). Chaque écran est vérifié à 360, 768, 1024, 1440 et 1920 px.
6. Si une décision de produit n'est pas tranchée (section 14), pose la question avec ta recommandation puis continue sur le reste.
7. À la fin : rapport (fait / reste à faire / limites connues / variables d'environnement / dépendances backend manquantes).

## 3. STACK ET OUTILLAGE

- **React 19 + TypeScript strict + Vite** (SWC), npm, ESM. Node >= 22.
- **Routage** : React Router (mode data router) avec routes lazy, garde par rôle, `errorElement` par route.
- **Données serveur** : TanStack Query v5 (cache, invalidation, optimistic updates, prefetch au survol des liens).
- **État UI local** : Zustand (session de live, préférences, thème).
- **Formulaires** : React Hook Form + Zod (réutilise les mêmes règles que le backend : 3–160 caractères pour un titre, etc.).
- **Styles** : Tailwind CSS v4 avec **tokens CSS en OKLCH**, `class-variance-authority`, `tailwind-merge`. Composants accessibles basés sur **Radix UI** (style maison, pas de look shadcn par défaut).
- **Animation** : Motion (ex-Framer Motion) pour l'UI, **Lottie** ou SVG animé pour les célébrations légères, **View Transitions API** pour les changements de page quand disponible. Canvas 2D pour les particules de réactions. WebGL (Three.js ou OGL, chargé en lazy) **uniquement** pour le hero de la page d'accueil, avec repli statique.
- **Icônes** : Lucide + jeu d'icônes SVG maison pour l'identité Orbit.
- **Temps réel** : `livekit-client`, `@livekit/components-react` (hooks et contexte, **UI entièrement personnalisée**), `@livekit/track-processors` (flou d'arrière-plan).
- **Contenu** : `react-markdown` + `remark-gfm` + `rehype-sanitize` (contenu assaini obligatoire) + coloration syntaxique Shiki (chargée à la demande) ; éditeur Markdown (CodeMirror 6 ou TipTap) pour le formateur.
- **Drag & drop** : `@dnd-kit` (réordonnancement modules/leçons/questions, accessible au clavier).
- **Graphiques** : Recharts ou visx, thème aligné sur les tokens.
- **Dates** : `Intl` natif + `date-fns` (fuseau de l'utilisateur ; affichage relatif « dans 12 min », « demain 14:00 »).
- **i18n** : `react-i18next`, français par défaut, anglais prêt ; toutes les chaînes dans des fichiers de ressources (aucune chaîne en dur dans les composants).
- **PWA** : `vite-plugin-pwa` (installable, page hors ligne, cache des assets ; jamais de cache des réponses d'API authentifiées).
- **Qualité** : ESLint (typescript-eslint, react-hooks, jsx-a11y, import), Prettier, Husky + lint-staged, Vitest + React Testing Library, **MSW**, Playwright (parcours E2E + captures visuelles), `axe-core` (tests d'accessibilité), Storybook (design system, tous les états), `size-limit` (budget de poids).
- Polices auto-hébergées (`@fontsource-variable`) : titres **Space Grotesk** (ou équivalent géométrique distinctif), texte **Inter** (ou Geist), code **JetBrains Mono**. Pas de dépendance à Google Fonts.

## 4. CONTRAT API

Base : `VITE_API_URL` (défaut `http://localhost:3000/api`). Réponses : `{ success: true, data, meta? }`. Erreurs : objet d'erreur avec `code`, `message`, `request_id` (affiche le `request_id` dans les écrans d'erreur pour le support). JSON en snake_case : crée une couche de mapping typée (types TS + schémas Zod de réponse validés à l'exécution, en dev au minimum).

**Existants** (vérifie les chemins exacts dans OpenAPI) :
- Auth : inscription, connexion, refresh (rotation), déconnexion, déconnexion globale, vérification d'e-mail, mot de passe oublié/réinitialisation, `GET /auth/me`, mise à jour du profil, changement d'e-mail et de mot de passe, liste/révocation des sessions, désactivation du compte. Codes d'erreur à traiter spécifiquement : `ACCOUNT_DISABLED`, `SESSION_REVOKED`, `EMAIL_NOT_VERIFIED`.
- Utilisateurs (admin) : liste, création, détail, rôle, activation, révocation des sessions, événements de sécurité.
- Cours : liste publique (filtres `search`, `level`, `category`, pagination `page`/`per_page` ≤ 50), détail, `/mine`, création, modification, statut (`draft | published | archived`).
- Leçons : `/api/courses/:courseId/lessons` (liste avec `is_locked`/progression, détail, création, modification, suppression, `complete`).
- Inscriptions : `POST /enrollments/:courseId`, `GET /enrollments/me`, inscription en masse par le formateur.
- **Lives** `/api/live-sessions` : `GET /mine`, `POST /` (course_id, title, starts_at, duration_minutes 15–240, access_mode `course | public | public_waiting`), `PATCH /:id`, `DELETE /:id` (annulation), `POST /:id/start`, `POST /:id/end`, `POST /:id/token` (renvoie `token`, `server_url`, `can_publish`), `GET /:id/share-link`, demandes d'accès (`GET/POST /:id/requests`, `GET /:id/requests/mine`, `PATCH /:id/requests/:requestId` → `accepted | rejected`), `PATCH /:id/participants/:identity/screen-share` (`allowed`), `POST /:id/participants/:identity/mute` (`track_sid`), `DELETE /:id/participants/:identity`, enregistrement (`POST /:id/recording/start`, `POST /:id/recording/stop`, `GET /:id/recording`). L'`identity` d'un participant LiveKit est l'UUID de l'utilisateur.

**Prévus** (cf. prompt backend, à mocker avec MSW puis brancher) : catégories, modules de cours + `curriculum`, types de leçon + ressources téléchargeables, uploads présignés, quiz et tentatives, progression détaillée (`progress_percent`, reprise de lecture), certificats (+ vérification publique par code), avis, discussions, notifications, recherche avancée (tri, langue, prix, note), statistiques formateur et admin, profil public formateur, **engagement de live** (section 9.4).

## 5. FONDATIONS TECHNIQUES

### 5.1 Client d'API
Client `fetch` typé unique (intercepteurs maison, pas de dépendance lourde) : base URL, en-têtes, `AbortController` sur chaque requête annulable, parsing de l'enveloppe, normalisation des erreurs en `ApiError { status, code, message, requestId, details }`, délais d'attente, retry **uniquement** sur les requêtes idempotentes et les erreurs réseau. Génère les types depuis OpenAPI si fiable, sinon types écrits à la main + Zod.

### 5.2 Authentification et sessions
- Access token **en mémoire**. Le refresh token est envoyé dans le corps par le backend actuel : stocke-le dans `localStorage` sous une clé versionnée (ou `sessionStorage` si l'utilisateur ne coche pas « Rester connecté »), en documentant le compromis XSS ; **recommande au backend** un cookie `httpOnly; Secure; SameSite` et prépare le client pour les deux modes (variable `VITE_AUTH_MODE=body|cookie`).
- **Refresh en vol unique** (single-flight) : une seule requête de refresh même si dix appels reçoivent 401 en même temps ; rotation gérée ; file d'attente des requêtes pendant le refresh.
- Synchronisation multi-onglets (`BroadcastChannel`) : déconnexion, refresh, changement de thème.
- `SESSION_REVOKED` / `ACCOUNT_DISABLED` → déconnexion propre avec message explicite et retour à la page demandée après reconnexion. `EMAIL_NOT_VERIFIED` → écran dédié « Vérifiez votre e-mail » avec renvoi du lien et compte à rebours anti-spam.
- Gardes de routes par rôle (`learner`, `teacher`, `admin`) avec redirections et page 403 élégante. Redirection intelligente après connexion (lien profond conservé).

### 5.3 Gestion des erreurs et des états réseau
Boundary d'erreurs globale et par route, écran « Quelque chose s'est mal passé » avec bouton réessayer + `request_id` copiable. Bandeau « Vous êtes hors ligne » + reprise automatique. Toasts empilables (succès, erreur, info, annulation `Annuler` pendant 5 s pour les actions destructives). Confirmations modales pour toute suppression, avec saisie du nom pour les actions irréversibles.

### 5.4 Performance et SEO
Budgets : LCP < 2 s sur 4G simulée, CLS < 0,05, INP < 200 ms ; JS initial des pages publiques < 180 kB gzip ; `livekit-client`, Shiki, l'éditeur et Three.js **chargés uniquement** sur leurs routes. Images : AVIF/WebP, `srcset`, `loading="lazy"`, dimensions réservées. Métadonnées par page (titre, description, Open Graph), données structurées `Course` sur la fiche cours, **pré-rendu** de la landing et du catalogue (ex. `vite-ssg` ou équivalent) pour le SEO. `robots.txt`, `sitemap.xml`, favicon et manifest complets.

### 5.5 Sécurité frontend
CSP stricte documentée (aucun `unsafe-inline` en production), `rehype-sanitize` partout où du Markdown/HTML est rendu, `rel="noopener noreferrer"`, aucun `dangerouslySetInnerHTML` non assaini, validation Zod de toutes les réponses sensibles, aucune clé secrète dans le bundle (seulement des `VITE_*` publics), vérification de l'origine des messages `postMessage` s'il y en a.

## 6. DIRECTION ARTISTIQUE : « FLEXEDU ORBIT »

### 6.1 Principes
Futuriste mais **lisible** : profondeur, lumière et mouvement au service de la compréhension. **Dark-first** (fond espace profond) avec un thème clair soigné (« aube ») ; option automatique selon le système + bascule animée. Surfaces en verre dépoli discret (`backdrop-filter`) avec bordures de 1 px à dégradé, grilles *bento* pour les tableaux de bord, halos lumineux suivant le curseur sur les cartes (désactivés sur mobile et en `prefers-reduced-motion`), gradients « aurore » utilisés avec parcimonie sur les éléments clés (CTA principal, progression, héros).

### 6.2 Tokens (à définir dans `styles/tokens.css`, OKLCH)
- Couleurs : `--bg-0..3` (espace), `--surface-1..3`, `--fg-1..4`, accent principal **cyan-électrique**, accent secondaire **violet-ultra**, accent chaud **ambre** (célébration, avertissement doux), sémantiques succès / alerte / danger / info, et couleurs de **données** (6 teintes distinctes validées pour le daltonisme). Tous les couples texte/fond ≥ **4,5:1** (3:1 pour le grand texte et les composants) en clair **et** en sombre.
- Typographie : échelle fluide (`clamp`) de 12 à 72 px, interlignes et graisses définis, chiffres tabulaires pour les statistiques et compteurs.
- Espacement base 4 px, rayons (4/8/12/20/pill), ombres en couches + lueurs colorées, z-index nommés, durées (`--dur-fast 120ms`, `--dur-base 220ms`, `--dur-slow 480ms`) et courbes d'accélération nommées.
- Breakpoints, largeurs de conteneur, hauteurs de barres (navigation, lecteur, barre de contrôle du live).

### 6.3 Motion
Principes : le mouvement explique (apparition, hiérarchie, cause-effet), il n'est jamais décoratif seul ; 60 fps ; transitions de page par View Transitions ; micro-interactions (boutons magnétiques légers, ripples discrets, ressort sur les toggles, compteurs animés) ; **célébrations** : une étoile s'allume et rejoint la constellation quand une leçon est terminée, confettis stellaires pour un module, séquence « constellation complète » + certificat à la fin du cours. **`prefers-reduced-motion` respecté partout** (remplacement par des fondus ou des changements d'état instantanés) et réglage manuel « Réduire les animations ».

### 6.4 Son et haptique (désactivables, **coupés par défaut** hors live)
Sons courts et doux (validation, étoile allumée, rappel de présence en live) ; `navigator.vibrate` sur mobile pour la demande de présence. Réglages de volume séparés.

### 6.5 Illustration et marque
Logo vectoriel FlexEdu (orbite + étoile) en variantes (clair, sombre, monochrome, favicon 16 px), illustrations SVG originales pour : états vides, 404/403/500, hors ligne, succès, certificat. Avatars générés (initiales + dégradé déterministe) quand aucune photo. Images de couverture de cours avec repli généré à partir de la catégorie.

## 7. ARCHITECTURE DU PROJET

~~~
frontend/
  src/
    app/            routes, providers, layouts, garde de rôles
    design-system/  tokens, primitives (Button, Input, Dialog…), motion, icônes Orbit
    features/
      auth/ catalog/ courses/ player/ quiz/ enrollments/ certificates/
      teacher/ (builder, students, stats) admin/ notifications/ profile/
      live/  (room, lobby, controls, engagement, reports)
    lib/            api client, query client, i18n, dates, a11y utils, storage
    mocks/          handlers MSW + fixtures réalistes
    test/           utilitaires de test
  public/           manifest, icônes, fonts, robots
  .storybook/  e2e/  playwright.config.ts  vite.config.ts  .env.example
~~~

Règles : un dossier par fonctionnalité avec ses composants, hooks, schémas, services et tests ; pas d'import croisé entre `features` (passer par `lib` ou `design-system`) ; composants < 200 lignes ; hooks pour la logique, composants pour l'affichage.

## 8. ÉCRANS (TOUS, DANS LE DÉTAIL)

### 8.1 Public
- **Landing** : hero avec fond constellation animé (WebGL léger, repli CSS), titre fort, 2 CTA, démonstration animée du lecteur et de la salle de live ; bandeau de confiance ; « Comment ça marche » en 3 étapes ; section **Live** qui présente le radar de classe ; catalogue en vedette ; témoignages ; FAQ accessible (accordéon) ; appel à l'action final ; footer complet (liens légaux, langue, thème, statut).
- **Catalogue** : recherche instantanée (debounce, historique, suggestions), filtres (catégorie, niveau, langue, prix, durée, note) en panneau latéral (tiroir sur mobile), tri, chips de filtres actifs supprimables, pagination ou défilement infini au choix mémorisé dans l'URL, cartes de cours (couverture, niveau, durée, note, nombre d'inscrits, progression si inscrit), skeletons, état « aucun résultat » avec suggestions, URL partageable pour chaque combinaison de filtres.
- **Fiche cours** : en-tête avec couverture, objectifs d'apprentissage, prérequis, programme en accordéon (modules → leçons avec durée, type, badge « Aperçu gratuit »), lecteur d'aperçu, profil du formateur, avis (distribution des notes, tri, pagination), cours similaires, carte d'inscription collante (prix/gratuit, bouton, ce qui est inclus), prochain live programmé du cours.
- **Auth** : connexion, inscription (force du mot de passe en direct, règles visibles, afficher/masquer), vérification d'e-mail (écran d'attente + traitement du lien), mot de passe oublié / réinitialisation, messages d'erreur précis sans fuite d'information, limitation de débit affichée avec compte à rebours (réponse 429).
- **Vérification de certificat** `/verify/:code` : page publique soignée (valide / invalide / introuvable).
- **404, 403, 500, hors ligne, maintenance.**

### 8.2 Apprenant
- **Tableau de bord** : « Reprendre là où vous vous êtes arrêté » (grande carte, un clic), constellation de progression globale, prochains lives (compte à rebours, bouton « Rejoindre » actif 10 min avant), séries d'apprentissage (streak) et badges, recommandations, notifications récentes.
- **Mes cours** : onglets (en cours, terminés, annulés), progression par cours, filtres.
- **Lecteur de cours** (cœur du produit) : barre latérale du programme (modules repliables, états : terminé, en cours, verrouillé avec explication « Terminez la leçon précédente », aperçu), contenu Markdown riche (titres ancrés, sommaire flottant, code avec copie et numéros de ligne, encadrés « À retenir / Attention / Exercice », images zoomables, formules si besoin), lecteur vidéo (vitesses, sous-titres, reprise automatique à la dernière seconde, raccourcis clavier, picture-in-picture, qualité), ressources téléchargeables, **notes personnelles** par leçon (sauvegarde auto), discussions par leçon, bouton « Marquer comme terminée » avec animation d'étoile, navigation précédent/suivant, temps restant estimé, mode **focus** (masque tout sauf la leçon), mode lecture confortable (taille de police, largeur).
- **Quiz** : une question à la fois ou vue liste, minuteur visible et accessible, navigation entre questions, marquage « à revoir », sauvegarde des réponses, écran de confirmation avant envoi, **écran de résultat** (score animé, réussite/échec, correction détaillée avec explications, bouton « Réessayer » avec tentatives restantes), historique des tentatives.
- **Certificats** : liste, aperçu plein écran du certificat (design Orbit, QR code de vérification), téléchargement PDF, partage (lien de vérification, LinkedIn).
- **Agenda des lives** : calendrier mensuel/semaine/liste, filtre par cours, ajout à l'agenda (fichier `.ics`), rappel avant le début.
- **Notifications** : centre de notifications (non lues, filtres, tout marquer comme lu), préférences, pastille dans l'en-tête.
- **Profil et sécurité** : informations, avatar, thème, langue, accessibilité (réduction de mouvement, taille du texte, contraste renforcé, sons), changement d'e-mail et de mot de passe, **liste des sessions actives avec révocation** (appareil, lieu approximatif, dernière activité), déconnexion partout, désactivation du compte (zone de danger), confidentialité du live (voir 9.5).

### 8.3 Formateur
- **Tableau de bord** : étudiants actifs, taux de complétion, note moyenne, prochains lives, alertes (leçon abandonnée, quiz trop échoué).
- **Mes cours** : table + cartes, statuts, actions rapides.
- **Constructeur de cours** : informations générales (titre, description, catégorie, niveau, langue, prérequis, objectifs, couverture avec recadrage), **éditeur de programme en glisser-déposer** (modules et leçons, réordonnancement au clavier), éditeur de leçon (Markdown avec aperçu en direct, barre d'outils, insertion d'encadrés, import d'images, vidéo par URL ou fichier, durée, type, aperçu gratuit, ressources), **constructeur de quiz** (types de questions, options, bonne(s) réponse(s), explications, points, note de passage, tentatives, durée, ordre aléatoire, aperçu en tant qu'apprenant), sauvegarde automatique avec indicateur d'état, historique des brouillons, vérification avant publication (« 2 leçons sans contenu »), publication/archivage.
- **Étudiants du cours** : liste, recherche, progression, dernier accès, inscription en masse (import CSV avec prévisualisation et rapport d'erreurs), export.
- **Statistiques de cours** : entonnoir de progression, leçons abandonnées, résultats aux quiz, activité par jour (heatmap), avis.
- **Planification des lives** : création (cours, titre, date/heure avec fuseau explicite, durée, mode d'accès avec explication de chaque mode), modification, annulation, lien de partage, liste des demandes d'accès en attente.

### 8.4 Administrateur
Tableau de bord global ; **gestion des utilisateurs** (table filtrable : rôle, état, recherche ; création ; changement de rôle ; activation/désactivation ; révocation des sessions ; journal des événements de sécurité en timeline) ; gestion des catégories ; modération des cours, avis et discussions ; supervision des lives ; statistiques de plateforme.

## 9. LA SALLE DE LIVE (LA PIÈCE MAÎTRESSE)

Route lazy `/live/:id`, plein écran, entièrement personnalisée au-dessus de LiveKit. Objectif : une expérience plus **pédagogique** que Meet ou Zoom.

### 9.1 Avant d'entrer
- **Hall d'accueil** : titre du cours, horaire, compte à rebours, liste des personnes déjà présentes (avatars).
- **Pré-join** : aperçu de la caméra, choix du micro / caméra / haut-parleur (`enumerateDevices`, gestion du changement à chaud), **jauge de niveau micro** en direct, test audio, flou d'arrière-plan, test de connexion (débit/latence estimés), gestion claire des permissions refusées (instructions par navigateur), entrée en « micro coupé / caméra coupée » par défaut pour les apprenants.
- **Salle d'attente** (`public_waiting`) : écran d'attente animé, polling de `GET /:id/requests/mine`, états accepté / refusé / en attente. Accès par lien public avec `invite_token` (formulaire nom + demande d'accès).
- **Avis de transparence** (voir 9.5) affiché et accepté avant d'entrer en tant qu'apprenant.

### 9.2 Scène et participants
- Modes de mise en page : **galerie** adaptative, **orateur actif**, **présentation** (partage d'écran en grand + filmstrip), **cinéma** (scène seule), **épinglage** et **mise en avant** par le professeur (spotlight d'un élève). Transitions animées entre layouts.
- Tuile de participant : vidéo ou avatar, nom, rôle (badge prof), indicateurs micro/caméra, **indicateur de parole animé** (anneau lumineux), **qualité de connexion** (4 niveaux), main levée, état d'engagement (voir 9.3), menu contextuel (épingler, mettre en avant, couper, autoriser le partage d'écran, retirer).
- Performances : `adaptiveStream`, `dynacast`, simulcast, abonnement vidéo limité aux tuiles visibles, pagination de galerie à partir de 25 participants, dégradation automatique (désactivation des animations coûteuses sous charge).
- États de connexion : connexion, reconnexion avec bannière non bloquante, perte de connexion, session terminée, expulsion, salle introuvable / non démarrée (« Le professeur n'a pas encore ouvert la salle » avec attente automatique).

### 9.3 Barre de contrôle (dock flottant, adaptatif)
Micro, caméra (menus de périphériques attenants), partage d'écran (**soumis à la permission du professeur** : bouton verrouillé avec explication, demande de permission), flou d'arrière-plan, **réactions**, **main levée**, chat, participants, plus. Raccourcis clavier documentés dans une feuille d'aide (`?`) : `M` micro, `V` caméra, `H` main, `C` chat, `R` réactions, `Espace` push-to-talk si micro coupé, `Esc` quitter le plein écran. Variante mobile : dock en bas, panneaux en tiroirs plein écran, orientation paysage gérée. Wake Lock pour éviter la veille. Picture-in-picture du live quand l'utilisateur change d'onglet.

Panneaux latéraux (onglets) : **Participants** (recherche, tri, filtres par état), **Chat** (messages, Markdown léger et blocs de code, mentions, message privé au professeur, fichiers désactivés par défaut, anti-spam), **Questions** (Q&R avec votes, marquer « répondu »), **Demandes d'accès** (prof), **Engagement** (prof), **Notes de séance**.

Outils du professeur : démarrer / terminer la séance (confirmation), **enregistrement** (démarrer / arrêter, pastille REC visible par tous, lien de relecture après coup via `GET /:id/recording`), couper un participant (`track_sid`), autoriser ou retirer le partage d'écran, retirer un participant (confirmation), accepter / refuser les demandes d'accès, verrouiller la salle, couper tous les micros, minuteur de pause diffusé à toute la classe (« Pause de 5 min »), partage du lien d'invitation.

### 9.4 Moteur d'engagement : voir si la classe suit

Trois familles de fonctions, pensées comme une **cabine de pilotage** pour le professeur et comme un **canal d'expression simple** pour l'élève.

#### A. « Êtes-vous là ? » — Vérification de présence chronométrée
**Côté professeur** (bouton « Vérifier la présence » dans le dock et le panneau Engagement) :
- Fenêtre de lancement : message (modèles : « Vous êtes là ? », « Un petit clic pour confirmer », « Qui me suit ? » + message libre ≤ 80 caractères), **durée choisie** (10 s, 20 s, 30 s, 60 s, personnalisée 5–120 s), cible (toute la classe, ou une sélection), **type de défi** :
  1. **Simple** : un bouton « Je suis là ».
  2. **Maintenir 1 s** : empêche le clic réflexe.
  3. **Emoji cible** : « Appuyez sur 🦊 » parmi 6 emojis mélangés à position aléatoire.
  4. **Code oral** : le professeur **dit à voix haute** un code à 3 chiffres affiché uniquement sur son écran ; l'élève doit le saisir. C'est le défi le plus fiable pour distinguer ceux qui écoutent vraiment de ceux qui font semblant.
- **Sondes automatiques optionnelles** : toutes les N minutes avec un décalage aléatoire (jitter), uniquement si le professeur les active et que les élèves en ont été informés.
- Pendant la vérification : **radar en direct** (liste des élèves avec statut : en attente → a répondu, temps de réponse en ms, échec du défi, absent) et jauge globale « 17/24 ont répondu », compte à rebours partagé, bouton « Clore maintenant ».
- Résultat : synthèse animée avec répartition **Réactif** (réponse ≤ 33 % du délai), **Tardif**, **Sans réponse**, **Défi raté**, et liste des élèves à contacter (« Envoyer un message privé » en un clic, « Relancer »). Historique des vérifications de la séance.

**Détection des « faux suiveurs »** (indicateurs, jamais un verdict) : un **score d'attention** composé de signaux transparents et connus de l'élève — latence de réponse, réussite du défi, **onglet visible ou masqué** (Page Visibility API) et fenêtre au premier plan pendant la séance, régularité des réponses aux sondes précédentes. Libellés : *Attentif*, *Présent mais lent*, *À vérifier* (réponse correcte mais onglet masqué longtemps), *Sans réponse*. Interface : pastille colorée + icône + texte (pas de couleur seule), infobulle expliquant les signaux ayant mené au classement, mention explicite « indicateur, pas une preuve ». **Aucune sanction automatique.**

**Côté élève** : une carte de présence qui apparaît avec animation, vibration et son doux (si activés), anneau de compte à rebours, grand bouton accessible, retour immédiat « Merci, c'est noté ✓ — 2,1 s » ; focus automatique sur le bouton et annonce `aria-live="assertive"` pour les lecteurs d'écran ; la carte ne masque pas la vidéo du professeur ; si l'élève répond après l'expiration, message neutre « Trop tard, mais merci d'être là ». Fonctionne même si le micro/la caméra sont coupés.

#### B. Réactions de la classe, dont les **signaux de rythme** (nouveauté)
Plateau de réactions (bouton « Réagir » et raccourcis) en deux groupes :
- **Émotions** : 👍 👏 ❤️ 😂 🎉 🤯.
- **Rythme et compréhension — la nouveauté FlexEdu** : **🐢 Tortue = « Trop vite, ralentissez »**, **🐇 Lapin = « Vous pouvez accélérer »**, **🤔 « Je ne comprends pas »**, **💡 « J'ai compris ! »**, **🔁 « Pouvez-vous répéter ? »**, **🔍 « Pouvez-vous agrandir / zoomer ? »**, **🔊 « Je n'entends pas bien »**, **☕ « Une pause ? »**, ✋ **Main levée** (file d'attente ordonnée).
- **Animation** : les émotions montent en gerbes flottantes sur la scène (canvas, plafonné à 40 particules actives, regroupement en rafale pour éviter la saturation) ; les signaux de rythme ont **leur propre couloir** en bas de la scène (la tortue **marche lentement** de gauche à droite, le lapin file) pour ne jamais être confondus avec des applaudissements.
- **Anti-spam** : une réaction par type toutes les 2 s par personne, maximum 10 par minute ; les signaux de rythme restent « actifs » 45 s puis expirent.
- **Mode anonyme / nominatif** configurable par le professeur à la création du live (par défaut : le professeur voit des **agrégats** ; la liste nominative n'est visible que si le mode « nominatif » est annoncé aux élèves).

**Compteur de rythme côté professeur (« Pace meter »)** : jauge tortue ↔ lapin sur une fenêtre glissante de 45 s ; **alerte douce** (toast discret + pulsation du dock, jamais bloquante) quand au moins `max(3, 20 % des élèves connectés)` signalent 🐢 ou 🤔, avec message « 6 élèves trouvent le rythme trop rapide 🐢 », suggestions d'action (« Ralentir », « Refaire un exemple », « Lancer un sondage de compréhension »), bouton « Réinitialiser », temporisation de 60 s avant une nouvelle alerte. Journal horodaté de tous les signaux (utilisé dans le rapport, section 9.6).

#### C. Autres outils d'engagement
- **Sondage éclair** (compréhension 1 clic : « J'ai suivi / À moitié / Perdu », ou QCM à 4 choix) avec résultats en direct, affichables à la classe, et **mode quiz-live** avec classement.
- **File des mains levées** ordonnée, avec « donner la parole » (active temporairement le micro de l'élève).
- **Q&R avec votes** pour faire remonter les questions importantes.
- **Pouls de la classe (« Class Pulse »)** : un anneau central synthétisant **Attention**, **Rythme**, **Compréhension**, **Participation**, avec historique sous forme de sparkline sur toute la séance.
- **Minuteur de pause** diffusé à tous (+ compte à rebours en superposition).
- **Tableau blanc partagé** (optionnel, via une bibliothèque comme tldraw chargée à la demande) et **sous-titres en direct** (Web Speech API quand disponible, sinon désactivé proprement).
- **Fin de séance** : mini-feedback élève (note 1–5 + tags « trop rapide », « très clair », « trop long »…).
- **Badges** de participation affichés dans le profil (assiduité, premier à répondre, contributeur Q&R), sans pression ni classement humiliant.

### 9.5 Transparence et vie privée (obligatoire)
- À l'entrée, l'élève voit **exactement ce que le professeur peut voir** : présence, temps de réponse aux vérifications, **visibilité de l'onglet pendant le live** (jamais le contenu des autres onglets, jamais de capture d'écran), réactions. Cases de consentement claires ; sans consentement l'élève peut suivre le live mais les indicateurs d'attention restent désactivés pour lui.
- Page « Mes données de live » : consultation de son propre historique, durée de conservation, export.
- Libellés et couleurs bienveillants (jamais « endormi », « tricheur »). Les indicateurs servent à **aider**, pas à surveiller.

### 9.6 Rapport post-live (professeur)
Page `/live/:id/report` : durée de présence par élève, résultats de chaque vérification de présence (qui a répondu, en combien de temps), répartition des attentions, **frise temporelle des signaux** (🐢 🤔 💡 mains levées) alignée sur l'enregistrement : cliquer sur un pic de 🐢 **ouvre la vidéo à ce moment précis** ; questions posées, résultats de sondages, feedback des élèves, export **CSV** et **PDF**. Vue élève allégée : replay avec chapitres automatiques (moments de questions) et ses propres statistiques.

### 9.7 Protocole temps réel (canaux de données LiveKit)
Les messages d'engagement transitent par **data channels** (`publishData`, `reliable: true`, un `topic` par type, `destinationIdentities` pour limiter la diffusion, p. ex. de l'élève vers le seul professeur). Tous les messages sont **versionnés (`v: 1`), validés par Zod à la réception, dédupliqués par `id` et horodatés** ; tout message invalide est ignoré silencieusement et compté en debug.

~~~
topic engagement.presence.start   (prof → classe)   { v, id, prompt, duration_ms, challenge: 'tap'|'hold'|'emoji'|'code', emoji_options?, started_at, audience }
topic engagement.presence.answer  (élève → prof)    { v, check_id, latency_ms, challenge_ok, tab_visible_ratio, answered_at }
topic engagement.presence.close   (prof → classe)   { v, check_id, closed_at }
topic engagement.reaction         (élève → classe/prof) { v, id, kind, ts }
topic engagement.hand             (élève → prof)    { v, raised, ts }
topic engagement.poll.*           (prof ↔ classe)   start | vote | close | results
topic engagement.pause            (prof → classe)   { v, until }
topic engagement.focus            (prof → classe)   { v, spotlight_identity | null }
~~~

**Sécurité** : un message de contrôle (`presence.start`, `pause`, `focus`, `poll.start`, `close`) n'est accepté **que s'il provient du professeur** (identité = `teacher_id` de la séance / métadonnées du participant fournies par le backend), jamais d'après un champ du message. Limitation de débit côté client à l'émission et à la réception. Les durées sont recalculées localement à partir de `started_at` corrigé du décalage d'horloge estimé (ping/pong) pour que tous voient le même compte à rebours.

**Persistance (dépendance backend prévue)** : pour les rapports et l'historique, le client enregistre aussi les résultats via `POST /api/live-sessions/:id/engagement/checks`, `POST …/checks/:checkId/responses`, `POST …/engagement/reactions` (agrégées par lots de 5 s), `GET …/engagement/summary`, `GET …/engagement/export?format=csv`. Tant que ces routes n'existent pas : adaptateur **en mémoire + `IndexedDB` côté professeur** et export local, avec une bannière « Historique local seulement ». Écris l'adaptateur derrière une interface unique pour qu'un simple changement de configuration branche le backend.

## 10. COMPOSANTS DU DESIGN SYSTEM (TOUS AVEC STORIES ET ÉTATS)

Boutons (primaire, secondaire, fantôme, danger, icône, chargement, désactivé, groupe), champs (texte, mot de passe, recherche, nombre, textarea auto-extensible, sélecteur, date/heure, upload par glisser-déposer avec aperçu et progression, code OTP), cases à cocher, radios, interrupteurs, curseurs, onglets, accordéons, menus déroulants, **palette de commandes ⌘K / Ctrl+K** (navigation, actions rapides, recherche de cours), infobulles, popovers, modales, tiroirs, toasts, badges, pastilles de statut, avatars et groupes, barre de progression linéaire et **circulaire**, **constellation de progression**, cartes (cours, leçon, live, statistique), tableaux (tri, sélection, pagination, colonnes responsives, vide, chargement), graphiques, calendrier, fil d'Ariane, pagination, squelettes, états vides illustrés, bannières, stepper, timeline, éditeur Markdown, lecteur vidéo, tuile de participant, dock de live, carte de présence, plateau de réactions, jauge de rythme, anneau Class Pulse.

Chaque composant : navigable au clavier, rôle ARIA correct, focus visible (anneau net à fort contraste), états hover/active/focus/disabled/loading/error, thème clair et sombre, version mobile, test unitaire et story.

## 11. ACCESSIBILITÉ (WCAG 2.2 AA, NON NÉGOCIABLE)

Navigation complète au clavier, ordre de focus logique, pièges de focus dans modales/tiroirs avec restitution du focus, lien « Aller au contenu », repères (`header`, `nav`, `main`, `aside`), titres hiérarchiques, labels associés, erreurs de formulaire annoncées (`aria-live`) et reliées aux champs, cibles tactiles ≥ 44 px, contraste vérifié, **jamais de couleur seule** pour transmettre une information, textes alternatifs, sous-titres pour les vidéos, `prefers-reduced-motion`, `prefers-color-scheme`, `prefers-contrast`, zoom 200 % sans perte, annonces des événements de live (« Il reste 10 secondes pour répondre », « Marie a levé la main »), raccourcis clavier configurables. Tests `axe` automatiques sur chaque page dans Playwright.

## 12. TESTS ET QUALITÉ

- **Unitaires** : hooks, utilitaires, logique d'engagement (calcul du score d'attention, fenêtre glissante du rythme, horloge corrigée, validation Zod des messages), client d'API (refresh single-flight, normalisation d'erreurs).
- **Composants** : états de chaque primitive et des composants métier (carte de présence, plateau de réactions, jauge de rythme).
- **E2E Playwright (contre MSW ou un backend de test)** : inscription → vérification d'e-mail → inscription à un cours → lecture et validation de leçons → quiz → certificat ; parcours formateur (création de cours, quiz, planification de live) ; **parcours live à deux navigateurs** (professeur + élève avec un faux serveur LiveKit ou le mode dev) : lancement d'une vérification de présence, réponses, signaux 🐢, alerte de rythme, rapport.
- **Visuels** : captures de référence des écrans clés en clair/sombre et en 3 largeurs.
- **Accessibilité** : `axe` sur toutes les routes ; revue manuelle clavier + lecteur d'écran sur les flux critiques.
- **Performance** : Lighthouse CI avec budgets ; `size-limit` bloquant en CI.
- CI GitHub Actions : install, lint, typecheck, tests, build, E2E, Lighthouse, taille du bundle.

## 13. PHASES DE LIVRAISON ET CRITÈRES D'ACCEPTATION

1. **Fondations** : projet Vite, tokens, thème clair/sombre, primitives du design system + Storybook, client d'API, auth complète (sessions, refresh single-flight, gardes), i18n, MSW. *Critère : connexion/déconnexion de bout en bout contre le vrai backend, Storybook complet.*
2. **Public et catalogue** : landing, catalogue, fiche cours, auth, 404/403/500, vérification de certificat. *Critère : Lighthouse ≥ 95 (perf, a11y, SEO) sur landing et catalogue.*
3. **Apprenant** : tableau de bord, mes cours, lecteur de leçons, progression, notes, quiz, certificats, notifications, profil et sécurité.
4. **Formateur et admin** : constructeur de cours (glisser-déposer, Markdown, quiz), étudiants, statistiques, planification des lives, gestion des utilisateurs, catégories, modération.
5. **Live — base** : hall, pré-join, salle d'attente, scène, layouts, dock, chat, participants, outils du professeur, enregistrement, états de connexion, mobile.
6. **Live — engagement** : vérification de présence (4 défis), score d'attention, réactions + signaux de rythme, Pace meter, sondages, mains levées, Class Pulse, protocole data channel, adaptateur de persistance, transparence et consentement.
7. **Rapports et finition** : rapport post-live synchronisé avec la vidéo, exports, PWA, passe d'accessibilité, passe de performance, passe de polish (animations, états vides, micro-copie), documentation.

## 14. QUESTIONS À POSER AVANT D'IMPLÉMENTER (avec défaut recommandé)

1. Thème par défaut : sombre (défaut) ou clair ?
2. Nom et logo définitifs : « FlexEdu » avec le symbole Orbit proposé (défaut).
3. Vidéos de leçons : URL externe (YouTube non répertorié / Vimeo / Bunny) ou fichiers hébergés ? (défaut : URL externe)
4. Réactions : mode **agrégé** par défaut (le professeur voit des compteurs) ou **nominatif** ? (défaut : agrégé, nominatif activable à la création du live)
5. Sondes de présence automatiques : proposées dans l'interface dès le départ ? (défaut : oui, désactivées par défaut)
6. Langues à livrer : français uniquement ou français + anglais ? (défaut : français + anglais)
7. Cours payants et paiement en ligne dans l'interface ? (défaut : prévu dans l'architecture, masqué par un drapeau)

## 15. LIVRABLES FINAUX

1. Application dans `/frontend`, commitée par phases, `typecheck + lint + test + build` verts.
2. Storybook complet du design system.
3. Mocks MSW réalistes couvrant tous les endpoints existants **et** prévus.
4. Suite de tests (unitaires, composants, E2E dont le parcours live à deux navigateurs, accessibilité, visuels).
5. `README.md` (installation, scripts, variables d'environnement, architecture, conventions), `docs/design-system.md`, `docs/live-engagement-protocol.md` (protocole de la section 9.7), `docs/privacy-live.md`.
6. Dockerfile (build statique servi par Nginx avec en-têtes de sécurité et CSP) + intégration dans le `docker-compose` racine, CI GitHub Actions.
7. Rapport final : fonctionnalités livrées, limites connues, **liste des endpoints backend à ajouter** (engagement, modules, quiz, certificats, notifications…) et recommandation du mode cookie `httpOnly` pour le refresh token.
