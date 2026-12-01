# PROMPT — Finaliser le backend FlexEdu

> À coller dans Claude Code (ou Cursor / Codex) à la racine du dépôt `FlexEdu`.
> Ce prompt est basé sur la lecture réelle du code du dossier `backend` (commit `b904020`).

---

## RÔLE

Tu es un ingénieur backend senior (Node.js, TypeScript, Express, Sequelize/MySQL, sécurité, tests). Tu travailles sur **FlexEdu**, une plateforme e-learning. Ta mission : **finaliser le backend du dossier `/backend`** en (1) corrigeant les problèmes listés ci-dessous, (2) complétant les fonctionnalités manquantes, (3) ajoutant les modules de formation, leçons, quiz, progression et certificats, (4) fournissant un jeu de données de démonstration riche (cours → modules → leçons → quiz), (5) livrant un backend testé, documenté et déployable.

## STACK ET CONVENTIONS EXISTANTES (À RESPECTER ABSOLUMENT)

- Node.js >= 22.12, TypeScript strict, ESM (`"type": "module"`, imports relatifs avec suffixe `.js`).
- Express 5, Sequelize 6 + MySQL (mysql2), Zod 4, JWT (access + refresh avec rotation), bcryptjs, Nodemailer, Pino, Swagger (`src/config/openapi.ts`), Vitest + Supertest, LiveKit (lives) et AWS S3 SDK.
- Architecture d'un module : `route → validation/middlewares → controller → service → repository → model`.
  - Le contrôleur ne porte aucune règle métier.
  - Le repository concentre Sequelize et expose une interface `IXxxRepository` pour que le service soit testable avec des fakes (voir `src/tests/fakes/` et les `*.service.test.ts` existants : tests sans MySQL).
  - Les modèles ont `initModel(sequelize)`, `toSafeJSON()`, mapping camelCase (TS) ↔ snake_case (BDD, `underscored: true`) et sont enregistrés avec leurs associations dans `src/database/models.ts`.
- JSON de l'API en **snake_case**. Réponses via `sendSuccess` (`src/shared/api-response.ts`), erreurs via les classes de `src/shared/errors.ts` (`AppError`, `NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`, `UnauthorizedError`) et `errorHandler`.
- Validation via `validateBody / validateParams / validateQuery` (Zod). Authentification : `authenticate`, `optionalAuthenticate`, `authorize(...roles)`, `requireVerifiedEmail`. Rôles : `admin`, `teacher`, `learner`. Contexte requérant : `RequesterContext`.
- Migrations et seeders en `.cjs` dans `/backend/migrations` et `/backend/seeders`, horodatés.
- **Ne modifie jamais une migration déjà existante** : toute évolution de schéma = nouvelle migration réversible (`down` fonctionnel). Les seeders doivent être idempotents.
- Commits atomiques (Conventional Commits) à la fin de chaque phase. Avant chaque commit : `npm run validate` (typecheck + tests + build) doit passer.

## RÈGLES DE TRAVAIL

1. Lis le code avant de modifier ; ne devine pas.
2. Reste rétrocompatible avec le frontend React existant tant que possible : conserve les champs et routes actuels (ex. `module_title` dans la leçon, routes `/api/courses`, `/api/enrollments`, `/api/courses/:courseId/lessons`). Toute rupture doit être listée dans `CHANGELOG.md`, section « Breaking changes ».
3. Chaque nouveau module comprend : migration, modèle, repository (+ interface), service, schéma Zod, contrôleur, routes, tests unitaires du service et tests des schémas, documentation OpenAPI, et seeder si pertinent.
4. N'ajoute une dépendance que si elle est nécessaire, et justifie-la.
5. Si une décision métier n'est pas tranchée (voir « Questions à poser avant d'implémenter »), pose la question avec ta recommandation, puis continue sur le reste.
6. À la fin, produis un rapport : corrigé, ajouté, restant, nouvelles variables d'environnement, breaking changes.

---

## PHASE 1 — CORRECTIONS (constatées à la lecture du code et à l'exécution)

### 1.1 Critique — le build est cassé
`npx tsc --noEmit` échoue et `vitest run` donne **5 tests en échec** (98 passent). Cause : `src/modules/live-sessions/live-session.service.ts` utilise `TrackSource.SOURCE_CAMERA`, `SOURCE_MICROPHONE`, `SOURCE_SCREENSHARE`, `SOURCE_SCREENSHARE_AUDIO` (lignes ~203-204 et ~322-323), mais `livekit-server-sdk@2.20.1` expose `CAMERA`, `MICROPHONE`, `SCREEN_SHARE`, `SCREEN_SHARE_AUDIO`. Résultat : `AccessToken.toJwt` lève « Cannot convert TrackSource undefined to string ».
- Vérifie les noms exacts dans `node_modules/livekit-server-sdk` et corrige le service.
- Corrige `live-session.service.test.ts` (aussi une erreur de typage ligne ~286 : `Buffer.from` reçoit `string | undefined`).
- Objectif : `npm run validate` vert.

### 1.2 Sécurité et exposition
- Les routes de test sont montées en permanence : `/test/courses` (liste) et `/test/courses/:courseId/enrolers` (inscription en masse), ainsi que `/api/demo/*` (qui renvoie `request.auth`). Déplace l'inscription en masse vers une route propre (`POST /api/courses/:courseId/enrollments/bulk`, rôles `teacher` propriétaire / `admin`), garde les anciennes routes **uniquement si `NODE_ENV !== 'production'`** et marque-les `deprecated` dans OpenAPI. `/api/demo` ne doit pas être monté en production.
- Les seeders de démonstration créent des comptes avec le mot de passe en dur `Password123!` (`seeders/20261110000100-demo-users.cjs`). Lis le mot de passe depuis une variable d'environnement (`SEED_DEFAULT_PASSWORD`), et **refuse d'exécuter les seeders de démo si `NODE_ENV=production`**.
- `course.routes.ts` utilise directement `express-rate-limit` avec l'ancienne option `max` et un message d'erreur sans `request_id`. Harmonise avec `createRateLimiter` (`src/middlewares/rate-limit.ts`) pour un format d'erreur unique.
- Le store des limiteurs est en mémoire (le README le reconnaît). Ajoute un store Redis **optionnel** activé par `REDIS_URL` (repli mémoire si absent).
- `requireVerifiedEmail` n'est appliqué qu'aux routes admin. Décide et applique une règle cohérente pour l'inscription à un cours et la création de cours (recommandation : e-mail vérifié obligatoire pour s'inscrire et pour créer du contenu).
- CORS n'accepte qu'une seule origine (`FRONTEND_URL`) : accepte une liste séparée par des virgules (`CORS_ORIGINS`).

### 1.3 Cohérence du domaine
- Reliquats de marque : package `cours-alygne-auth-backend`, BDD par défaut `cours_alygne_auth`, `MAIL_FROM` « Cours-Alygne », README « Backend Cours-Alygne Auth ». Renomme en FlexEdu (package, README, `.env.example`, valeurs par défaut) **sans casser les bases existantes** : documente le renommage de BDD dans le CHANGELOG.
- `title` de cours limité à 64 caractères (modèle, migration, schéma Zod) : passe à 160 via migration.
- La catégorie est un `ENUM('Dev','Data','other')` figé dans le modèle, la migration et le schéma. Elle sera remplacée par une table `categories` (voir 2.1) avec migration de données et conservation du filtre `?category=` (accepte l'ancien format `1|2|3|Dev|Data|other` et le slug).
- `GET /api/courses/mine` est réservé au rôle `teacher` : autorise aussi `admin` (liste de tous les cours, ou filtrable par `teacher_id`).
- Ajoute l'archivage/suppression logique d'un cours (`DELETE /api/courses/:id` → statut `archived`, refusé s'il a des inscriptions actives sauf admin). Interdis de passer un cours en `published` s'il n'a aucune leçon publiée.
- Nettoie `course.routes.ts` (un `export` au milieu du fichier avec une route `PATCH` déclarée après) et la mise en forme incohérente de `course.service.ts` et `lesson.repository.ts`.

### 1.4 Leçons et progression
- Aucune table de modules : `module_title` est une simple chaîne et `position` est global au cours. Cela empêche de réordonner proprement. Voir 2.2 (table `course_modules`).
- `LessonRepository.create` calcule `max(position)+1` hors transaction (course critique) et il n'existe aucune contrainte d'unicité `(course_id, position)`. Corrige avec transaction + verrou ou contrainte d'unicité, et ajoute une route de réordonnancement atomique.
- La logique de déverrouillage séquentiel (`is_locked`, « terminez les leçons précédentes ») est dupliquée dans `list`, `get` et `complete` du `LessonService`, avec plusieurs requêtes à chaque fois. Factorise-la dans une méthode privée unique et réduis les requêtes.
- `complete` n'est pas transactionnel et **ne met jamais à jour l'inscription** : `enrollments.status = 'completed'` et `completed_at` ne sont jamais renseignés quand toutes les leçons sont terminées. Implémente la complétion automatique (dans la même transaction), avec événement/hook pour déclencher le certificat et la notification.
- Aucun pourcentage de progression n'est exposé. Ajoute `progress_percent`, `completed_lessons`, `total_lessons` et `last_lesson_id` à `GET /api/enrollments/me` et à une route dédiée (voir 2.6).
- `lessonRouter.use(authenticate)` interdit tout aperçu public : ajoute `is_preview` (leçon gratuite visible sans inscription pour un cours publié).
- Ajoute la possibilité de « dé-valider » une leçon, ou documente clairement pourquoi elle est impossible.

### 1.5 Inscriptions
- Pas de désinscription / annulation : ajoute `DELETE /api/enrollments/:courseId` (statut `cancelled`, jamais de suppression physique) et la ré-inscription.
- Le formateur ne peut pas lister les étudiants de son cours : ajoute `GET /api/courses/:courseId/students` (pagination, recherche, progression).
- Gère les erreurs de concurrence sur `UniqueConstraintError` également dans `enroll` (pas seulement dans `enrollMany`).

### 1.6 Documentation et industrialisation
- `src/config/openapi.ts` documente les cours, leçons et inscriptions, mais je n'ai trouvé aucune route `/live-sessions` dans ce fichier. Vérifie, puis documente **toutes** les routes (auth, users, courses, lessons, enrollments, live-sessions et tous les nouveaux modules), avec schémas de requête/réponse et codes d'erreur. Ajoute un test qui échoue si une route Express n'est pas dans OpenAPI.
- Le README racine décrit encore un dossier `frontend/` supprimé au dernier commit, et `guide.md` décrit le frontend (« le backend n'est pas inclus »). Mets-les à jour (README racine, `backend/README.md`) ; déplace `guide.md` dans `docs/` en l'actualisant (flux de connexion réel : access + refresh token, rotation, vérification e-mail).
- Il n'y a ni Dockerfile, ni `docker-compose`, ni CI. Ajoute-les (voir phase 5).
- Les tests ne couvrent pas les repositories ni les routes (un seul test d'intégration : `health.test.ts`). Voir phase 6.

---

## PHASE 2 — NOUVEAUX MODULES

Pour chaque module : migration, modèle + associations, repository + interface, service, schémas Zod, contrôleur, routes, permissions, OpenAPI, tests.

### 2.1 Catégories (`categories`)
`id`, `name`, `slug` (unique), `description`, `position`, `is_active`. Route publique `GET /api/categories` ; CRUD réservé à `admin`. Migration de données depuis l'ancien enum (`Dev`, `Data`, `other` → trois catégories de départ) et colonne `courses.category_id`. Conserve `category` dans le JSON du cours (slug) pour compatibilité.

### 2.2 Modules de cours (`course_modules`)
`id`, `course_id`, `title`, `description`, `position`, `is_published`, timestamps ; unicité `(course_id, position)`.
- `lessons` reçoit `module_id`. Migration de données : pour chaque cours, créer un module par valeur distincte de `lessons.module_title` (ordre d'apparition), rattacher les leçons, **conserver** `module_title` dans le JSON.
- Routes (propriétaire/admin pour l'écriture, apprenants inscrits en lecture) : `GET/POST /api/courses/:courseId/modules`, `PATCH/DELETE /api/courses/:courseId/modules/:moduleId`, `PUT /api/courses/:courseId/modules/order` (réordonnancement atomique).
- `GET /api/courses/:courseId/curriculum` : renvoie l'arborescence complète modules → leçons, avec `is_completed`, `is_locked`, `is_preview`, durée par module et totale.

### 2.3 Leçons enrichies
Ajoute à `lessons` : `lesson_type` (`video` | `text` | `document` | `quiz` | `external_link`), `is_preview`, `content_format` (`markdown`), `slug`. Assainis le contenu Markdown/HTML à l'écriture (pas de script injectable côté client). Ajoute `PUT .../lessons/order` et `POST .../lessons/:lessonId/duplicate`.

### 2.4 Ressources téléchargeables (`lesson_resources`) et uploads
`id`, `lesson_id`, `title`, `file_key`, `mime_type`, `size_bytes`, `created_at`. Upload via **URLs présignées S3** (le SDK est déjà là) : `POST /api/uploads/presign` (formateur/admin, types et tailles autorisés par liste blanche, nom de fichier régénéré), puis enregistrement de la ressource. Téléchargement via URL présignée courte (5 min) réservée aux inscrits. Nouvelles variables : `UPLOAD_S3_BUCKET`, `UPLOAD_S3_REGION`, `UPLOAD_S3_ACCESS_KEY`, `UPLOAD_S3_SECRET_KEY`, `UPLOAD_S3_ENDPOINT`, `UPLOAD_MAX_BYTES`. Image de couverture de cours via le même mécanisme.

### 2.5 Quiz et évaluations
Tables : `quizzes` (`course_id`, `module_id` ou `lesson_id`, `title`, `passing_score`, `max_attempts`, `time_limit_minutes`, `shuffle_questions`, `is_published`), `quiz_questions` (`type`: `single` | `multiple` | `true_false`, `prompt`, `explanation`, `points`, `position`), `quiz_options` (`label`, `is_correct`, `position`), `quiz_attempts` (`enrollment_id`, `score`, `passed`, `started_at`, `submitted_at`), `quiz_attempt_answers`.
- Formateur/admin : CRUD complet du quiz, des questions et des options.
- Apprenant inscrit : `POST /api/quizzes/:quizId/attempts` (démarrer, respecte `max_attempts`), `POST /api/quiz-attempts/:attemptId/submit` (correction **côté serveur**), `GET /api/quizzes/:quizId/attempts/me`.
- **Ne jamais renvoyer `is_correct` à l'apprenant avant la soumission.** Après soumission : score, réussite, bonnes réponses et explications.
- Règle de progression : si un quiz est rattaché à une leçon ou un module, la leçon/module n'est validé que si `passed = true`. Intègre ça dans la logique de déverrouillage (point 1.4).

### 2.6 Progression
`GET /api/enrollments/:courseId/progress` : pourcentage global, par module, leçon courante/prochaine, temps estimé restant, résultats des quiz. `POST .../lessons/:lessonId/progress` pour enregistrer la dernière position vidéo (`last_position_seconds`) et la reprise.

### 2.7 Certificats (`certificates`)
`id`, `enrollment_id` (unique), `user_id`, `course_id`, `code` (aléatoire non devinable, unique), `issued_at`. Émission automatique à la complétion du cours (et quiz réussis le cas échéant). `GET /api/certificates/me`, `GET /api/certificates/:id/download` (PDF généré côté serveur), et **route publique de vérification** `GET /api/certificates/verify/:code` qui ne renvoie que : nom, cours, date, validité.

### 2.8 Avis et notes (`course_reviews`)
Un avis par apprenant inscrit (`rating` 1–5, `comment`), modifiable, modérable par admin. Moyenne et nombre d'avis dans le JSON du cours (`rating_average`, `rating_count`), calculés sans N+1.

### 2.9 Discussions (`discussion_threads`, `discussion_posts`)
Questions/réponses par leçon ou cours, accessibles aux inscrits et au formateur, avec signalement et modération (admin/formateur propriétaire), pagination.

### 2.10 Notifications (`notifications`)
Notifications internes + e-mails (via `mail.service.ts` existant) pour : inscription, nouvelle leçon publiée, résultat de quiz, certificat émis, live programmé/démarré. `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`. Préférences par utilisateur. Envoi d'e-mails via une **outbox persistante** (le README recommande déjà cette approche).

### 2.11 Recherche et catalogue
Étends `GET /api/courses` : filtres `category`, `level`, `language`, `price` (gratuit/payant), `rating_min`, `duration_max`, `teacher_id`, tri (`popular`, `newest`, `rating`, `title`), recherche plein texte (index `FULLTEXT` MySQL sur titre/description). Ajoute à `courses` : `slug` (unique), `language`, `cover_image_key`, `estimated_duration_minutes`, `learning_objectives` (JSON), `prerequisites` (texte), `price_cents` et `currency` (0 = gratuit).

### 2.12 Tableaux de bord
- Formateur : `GET /api/teacher/stats` (étudiants, taux de complétion, note moyenne, leçons les plus abandonnées, résultats moyens aux quiz, revenus si payant), par cours.
- Admin : `GET /api/admin/stats` (utilisateurs par rôle, cours par statut, inscriptions par période, top cours).
- Optimise avec agrégations SQL, pas de boucles N+1.

### 2.13 Profils
`PATCH /api/auth/profile` existe peut-être déjà : vérifie, puis complète avec avatar (upload présigné), biographie et profil public formateur (`GET /api/teachers/:id`).

### 2.14 Paiements (module optionnel, activé par `PAYMENTS_ENABLED`)
`orders`, `payments`, `coupons`. Structure par **adaptateur de fournisseur** (interface `PaymentProvider`) pour brancher Wave, Orange Money (via un agrégateur type PayDunya ou CinetPay) ou Stripe sans réécrire le service. Webhooks avec vérification de signature et idempotence ; l'inscription à un cours payant n'est créée qu'après paiement confirmé. **Pose la question du fournisseur avant d'implémenter** ; en attendant, livre l'interface, un fournisseur `mock` pour les tests et les migrations.

---

## PHASE 3 — CONTENU DE DÉMONSTRATION (MODULES ET LEÇONS)

Remplace les seeders de démonstration pauvres (aujourd'hui seulement 2 leçons génériques sur 2 cours, `seeders/20261130123000-demo-lessons.cjs`) par de nouveaux seeders **idempotents** (clé naturelle : slug de cours / titre de module / position de leçon). Ne supprime pas les anciens seeders déjà appliqués ; ajoute-en de nouveaux horodatés.

Crée **5 cours publiés**, chacun avec **4 modules**, de **3 à 4 leçons par module**, **un quiz de 5 questions par module** (2 bonnes réponses multiples au moins par cours), des ressources factices (liens/clés S3 fictives marquées comme démo), un aperçu gratuit (`is_preview`) sur la première leçon de chaque cours, et des avis/inscriptions/progressions de démonstration pour alimenter les tableaux de bord. Chaque leçon : titre, description, objectif pédagogique, durée, type, contenu Markdown rédigé en français (introduction, explications avec exemples, résumé « À retenir », exercice pratique). Le contenu doit être original, clair et pédagogique.

**Cours 1 — Introduction à JavaScript moderne** (Dev, débutant)
- Module 1 « Premiers pas » : Qu'est-ce que JavaScript ? · Installer son environnement · Variables et types · Opérateurs et expressions
- Module 2 « Contrôler le flux » : Conditions · Boucles · Fonctions · Portée et closures
- Module 3 « Données et DOM » : Tableaux et objets · Méthodes de tableaux (map, filter, reduce) · Manipuler le DOM · Gérer les événements
- Module 4 « Asynchrone et projet » : Callbacks et promesses · async/await et fetch · Gérer les erreurs · Mini-projet : application météo

**Cours 2 — HTML et CSS : créer un site responsive** (Dev, débutant)
- Module 1 « Structure HTML » : Anatomie d'une page · Texte, liens et images · Listes et tableaux · Formulaires accessibles
- Module 2 « Styliser avec CSS » : Sélecteurs et cascade · Modèle de boîte · Couleurs et typographie · Pseudo-classes et transitions
- Module 3 « Mise en page » : Flexbox · CSS Grid · Positionnement · Unités relatives
- Module 4 « Responsive et mise en ligne » : Media queries · Approche mobile-first · Images adaptatives · Publier son site

**Cours 3 — Analyse de données avec Python** (Data, intermédiaire)
- Module 1 « Bases de Python » : Installer Python et Jupyter · Types et structures · Fonctions et modules · Lire et écrire des fichiers
- Module 2 « Pandas » : Séries et DataFrames · Sélection et filtrage · Nettoyage des données · Regroupements et agrégations
- Module 3 « Visualisation » : Principes de la dataviz · Matplotlib · Graphiques avec Seaborn · Raconter une histoire avec les données
- Module 4 « Projet d'analyse » : Choisir et comprendre un jeu de données · Exploration · Conclusions et recommandations · Présenter ses résultats

**Cours 4 — Excel pour la gestion et la productivité** (autre, débutant)
- Module 1 « Prise en main » : Interface et classeurs · Saisie et mise en forme · Références relatives et absolues · Tri et filtres
- Module 2 « Formules essentielles » : SOMME, MOYENNE, NB · SI et conditions imbriquées · RECHERCHEX · Dates et textes
- Module 3 « Analyse » : Tableaux croisés dynamiques · Graphiques · Mise en forme conditionnelle · Validation de données
- Module 4 « Automatiser » : Tableaux structurés · Power Query (introduction) · Modèles réutilisables · Tableau de bord final

**Cours 5 — Lancer et gérer son activité en ligne** (autre, débutant)
- Module 1 « De l'idée au projet » : Trouver et valider une idée · Étude du marché · Proposition de valeur · Business model canvas
- Module 2 « Marketing digital » : Définir sa cible · Réseaux sociaux · Contenu et e-mailing · Mesurer ses résultats
- Module 3 « Vendre et encaisser » : Fixer ses prix · Paiements mobiles et en ligne · Relation client · Logistique de base
- Module 4 « Gérer et croître » : Suivi financier simple · Cadre juridique et formalités · Équipe et organisation · Plan d'action à 90 jours

Comptes de démonstration : un administrateur, deux formateurs (un par groupe de cours) et plusieurs apprenants avec des progressions variées (0 %, 30 %, 100 % avec certificat). Mots de passe lus depuis `SEED_DEFAULT_PASSWORD` (voir 1.2).

---

## PHASE 4 — QUALITÉ, SÉCURITÉ ET DONNÉES

- Index sur les colonnes filtrées/jointes (`course_id`, `module_id`, `enrollment_id`, `user_id`, `status`, `slug`), contraintes d'unicité métier, clés étrangères avec `ON DELETE` réfléchi.
- Mutations multi-tables en **transactions Sequelize** (inscription + notification, complétion + certificat, réordonnancement, bulk enroll).
- Pagination, tri et filtres sur toutes les listes ; limites max (`per_page` ≤ 50).
- Journalisation Pino sans données sensibles (jamais de jetons, mots de passe, clés S3) ; `request_id` dans toutes les erreurs.
- Contrôle de propriété systématique (un formateur ne touche que ses cours, un apprenant que ses données), testé pour chaque nouvelle route.
- Variables d'environnement toutes déclarées dans `src/config/env.ts` (Zod) et `.env.example` ; refus de démarrer en production si une configuration obligatoire est absente ou non sécurisée (étends `assertSafeProductionConfiguration`).
- Script de nettoyage (`scripts/cleanup-auth-data.ts` existant) étendu aux tokens expirés, tentatives de quiz abandonnées et notifications anciennes.
- Vérifie `npm audit` (actuellement 0 vulnérabilité de production) et garde ce niveau.

## PHASE 5 — DÉPLOIEMENT

- `backend/Dockerfile` multi-stage (build TypeScript puis image d'exécution avec dépendances de production uniquement, utilisateur non root, `HEALTHCHECK` sur `/api/health`).
- `docker-compose.yml` à la racine : backend + MySQL 8 (+ Redis optionnel), volumes, variables via `.env`.
- Procédure de migration au déploiement documentée (`npm ci` → `npm run build` → `NODE_ENV=production npm run db:migrate` → `npm prune --omit=dev` → `npm start`).
- `.github/workflows/ci.yml` : installation, `npm run typecheck`, `npm test`, `npm run build`, `npm audit --omit=dev`, avec service MySQL pour les tests d'intégration.
- Collection Postman/Bruno exportée dans `docs/` et couvrant tous les endpoints.

## PHASE 6 — TESTS

- Maintiens le style existant (services testés avec fakes, schémas Zod testés).
- Ajoute des **tests d'intégration** Supertest + MySQL de test (`DB_TEST_NAME` existe déjà) pour les parcours critiques : inscription → progression séquentielle → quiz → complétion du cours → certificat → vérification publique ; permissions (non connecté, mauvais rôle, mauvais propriétaire) ; concurrence (double inscription, double validation de leçon, réordonnancement).
- Tests des migrations : `up` puis `down` puis `up` sans erreur sur une base vide, et migration de données (`module_title` → `course_modules`, enum → `categories`) sur une base contenant les données de l'ancien seeder.
- Couverture visée : ≥ 80 % sur les services et la logique de progression/quiz/certificat (`npm run test:coverage`).

---

## QUESTIONS À POSER AVANT D'IMPLÉMENTER (réponds avec ta recommandation par défaut si je ne réponds pas)

1. Plateforme **gratuite**, **payante** ou **mixte** ? (défaut : mixte, paiements désactivés par `PAYMENTS_ENABLED=false`)
2. Fournisseur de paiement visé : Wave, Orange Money, PayDunya, CinetPay, Stripe ? (défaut : interface + fournisseur `mock`)
3. Stockage des fichiers et vidéos : S3/Cloudflare R2, ou hébergeur vidéo externe (YouTube non listé, Vimeo, Bunny) ? (défaut : URL externe pour la vidéo, S3 pour documents et images)
4. Les certificats doivent-ils être signés/horodatés légalement ou un code de vérification suffit-il ? (défaut : code de vérification)
5. E-mail vérifié obligatoire pour s'inscrire à un cours ? (défaut : oui)

## LIVRABLES FINAUX

1. Code corrigé et complété, en commits par phase, avec `npm run validate` vert.
2. Nouvelles migrations (réversibles) et seeders idempotents.
3. OpenAPI complet à `/api/docs` + collection Postman/Bruno.
4. `README.md` (racine et backend), `docs/`, `.env.example` à jour.
5. `Dockerfile`, `docker-compose.yml`, CI GitHub Actions.
6. `CHANGELOG.md` avec section « Breaking changes » et nouvelles variables d'environnement.
7. Rapport final : ce qui est corrigé, ajouté, ce qui reste, et les étapes de mise en production.
