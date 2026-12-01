# Backend FlexEdu

## Stack

Node.js 22.12+, TypeScript strict, Express 5, Sequelize 6, MySQL, Zod, JWT, bcryptjs, Nodemailer, Pino, Swagger, Vitest et Supertest.

## Installation

~~~bash
cp .env.example .env
npm ci
npm run db:create
npm run db:migrate
npm run db:seed
npm run dev
~~~

## Scripts

| Commande | Rôle |
|---|---|
| npm run dev | serveur avec rechargement |
| npm run typecheck | vérification TypeScript |
| npm test | tests sans MySQL |
| npm run build | compilation production |
| npm run validate | typecheck + tests + build |
| npm run db:migrate | applique les migrations |
| npm run db:migrate:undo | annule le dernier lot |
| npm run db:seed | applique tous les seeders de démonstration |
| npm run auth:cleanup | purge les anciennes données après `npm run build` |
| npm run auth:cleanup:dev | exécute le nettoyage directement en développement |

## Architecture d’un module

~~~text
route → validation/middlewares → controller → service → repository → model → MySQL
~~~

Le contrôleur ne porte pas les règles métier. Les repositories concentrent Sequelize. Les services contrôlent les scénarios d’authentification.

## Tableaux de bord

- `GET /api/teacher/stats` : statistiques par cours, étudiants actifs/terminés, taux de complétion, moyenne des avis, scores de quiz, leçons avec le plus de progressions inachevées et montants des commandes payées.
- `GET /api/admin/stats` : utilisateurs par rôle, cours et inscriptions par statut, avis en attente, lives actifs, top 5 des cours et évolution mensuelle des inscriptions.
- Les anciennes routes `/api/dashboard/teacher` et `/api/dashboard/admin` restent disponibles comme alias de compatibilité.

## Profils publics des formateurs

- `GET /api/teachers/:id` : profil public d'un formateur actif, biographie, avatar via URL signée courte et liste de cours publiés.
- `PATCH /api/teachers/me/profile` : formateur connecté avec e-mail vérifié peut modifier son nom, sa biographie et sa clé d'avatar. L'avatar doit provenir de son propre espace d'upload et être une image JPEG, PNG ou WebP de 5 Mio maximum.

## Certificats de réussite

À la validation de la dernière leçon publiée, l'inscription passe à `completed` dans la même transaction que la progression. Un certificat idempotent est ensuite émis pour cette inscription. Son code aléatoire permet la vérification publique ; le PDF est généré côté serveur sans dépendance externe.

- `GET /api/certificates/me` : certificats de l'apprenant connecté.
- `GET /api/certificates/:id/download` : PDF pour le propriétaire ou un admin.
- `GET /api/certificates/verify/:code` : vérification publique limitée au nom, cours, date et validité.

## Avis et notes des formations

Un apprenant inscrit peut déposer un avis unique par cours (note de 1 à 5 et commentaire). Les avis restent privés du catalogue jusqu'à approbation par un administrateur. Leur auteur peut modifier ou supprimer son avis ; une modification remet l'avis en attente de modération. Les cours exposent `rating_average` et `rating_count`, calculés par sous-requêtes SQL dans les lectures catalogue (pas de requêtes N+1).

- `GET /api/courses/:courseId/reviews` : liste publique paginée des avis approuvés.
- `POST /api/courses/:courseId/reviews` : dépôt d'avis pour un apprenant inscrit.
- `PATCH /api/reviews/:reviewId`, `DELETE /api/reviews/:reviewId` : auteur ou admin.
- `GET /api/reviews/admin?status=pending` : file de modération paginée (admin).
- `PATCH /api/reviews/:reviewId/moderation` : admin uniquement.

## Suivi des étudiants par cours

`GET /api/courses/:courseId/students?page=1&per_page=20&search=...&status=active` retourne la liste paginée des apprenants, leur état d'inscription et leur progression agrégée. L'accès est limité au formateur propriétaire du cours et aux administrateurs.

## Ressources de leçon et stockage S3

La migration `20261202000500-create-lesson-resources.cjs` crée les métadonnées des ressources. Les fichiers restent privés dans un bucket S3 compatible ; l'API ne stocke jamais les octets.

1. Le formateur/admin appelle `POST /api/uploads/presign` avec `file_name`, `mime_type` et `size_bytes`.
2. Le client envoie le fichier avec PUT à `upload_url`, en conservant les en-têtes `Content-Type` et `Content-Length` retournés.
3. Le client enregistre la ressource via `POST /api/courses/:courseId/lessons/:lessonId/resources`. Le backend vérifie l'objet avec `HeadObject` avant insertion.
4. Un apprenant inscrit demande `GET /api/lesson-resources/:resourceId/download` et reçoit une URL valable cinq minutes.

Les types autorisés sont PDF, JPEG, PNG, WebP, TXT, DOCX, PPTX et XLSX. La limite est configurable par `UPLOAD_MAX_BYTES` (10 Mio par défaut, 100 Mio maximum). Variables : `UPLOAD_S3_BUCKET`, `UPLOAD_S3_REGION`, `UPLOAD_S3_ACCESS_KEY`, `UPLOAD_S3_SECRET_KEY`, `UPLOAD_S3_ENDPOINT`.

## Progression et reprise vidéo

La migration `20261202000400-add-video-progress-position.cjs` ajoute `last_position_seconds` à `lesson_progress`.

- `GET /api/enrollments/:courseId/progress` : progression détaillée, leçon courante/prochaine, avancement par module et durée restante.
- `POST /api/courses/:courseId/lessons/:lessonId/progress` avec `last_position_seconds` : sauvegarde la reprise pour l'apprenant inscrit. Les leçons verrouillées ne peuvent pas recevoir de progression.

## Métadonnées et gestion des leçons

La migration `20261202000300-enrich-lessons.cjs` ajoute un slug unique par cours, un type (`video`, `text`, `document`, `quiz`, `external_link`) et le format Markdown. Le contenu est assaini côté serveur avant stockage pour retirer les éléments HTML actifs, les gestionnaires d'événements et les URL JavaScript.

- `PUT /api/courses/:courseId/lessons/order` : réordonne la liste complète des leçons dans une transaction.
- `POST /api/courses/:courseId/lessons/:lessonId/duplicate` : crée une copie en brouillon avec un slug distinct.

## Catégories du catalogue

Les catégories sont stockées dans la table `categories` (slug unique, ordre et état actif). La migration `20261202000200-normalize-course-categories.cjs` crée les trois catégories initiales et rattache les cours existants via `courses.category_id`. Les valeurs historiques `Dev` et `Data` restent acceptées à l'entrée et les filtres numériques `1|2|3` sont convertis vers les slugs `dev|data|other`.

- `GET /api/categories` : catégories actives, public.
- `GET /api/categories/admin` : toutes les catégories, admin.
- `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id` : gestion admin. Une catégorie référencée par un cours ne peut pas être supprimée.

## Modules de cours et curriculum

Les cours possèdent désormais une structure hiérarchique dans `course_modules`. La migration `20261202000100-create-course-modules.cjs` crée un module pour chaque valeur historique de `lessons.module_title`, rattache les leçons et conserve le champ historique dans les réponses pour compatibilité.

- `GET /api/courses/:courseId/modules` : liste les modules publiés (ou tous pour le propriétaire/admin).
- `POST /api/courses/:courseId/modules` : crée un module (propriétaire/admin).
- `PATCH /api/courses/:courseId/modules/:moduleId` et `DELETE ...` : modifie ou supprime un module vide.
- `PUT /api/courses/:courseId/modules/order` : réordonne tous les modules dans une transaction.
- `GET /api/courses/:courseId/curriculum` : retourne modules, leçons, durées et état d'accès. Les visiteurs ne reçoivent pas le contenu des leçons non gratuites.

Les anciennes créations de leçons qui envoient seulement `module_title` restent acceptées : le repository retrouve ou crée le module correspondant. Les nouveaux clients peuvent envoyer `module_id`.

## Lives LiveKit

La migration `20261129100000-create-live-sessions.cjs` crée les séances planifiées. Appliquez-la avec `npm run db:migrate`. Configurez `LIVEKIT_URL`, `LIVEKIT_API_KEY` et `LIVEKIT_API_SECRET` à partir du projet LiveKit Cloud. Pour les enregistrements, configurez aussi `LIVEKIT_S3_BUCKET`, `LIVEKIT_S3_REGION`, `LIVEKIT_S3_ACCESS_KEY` et `LIVEKIT_S3_SECRET_KEY`; `LIVEKIT_S3_ENDPOINT` est facultatif pour un stockage S3 compatible tel que R2. Le bucket doit autoriser l’écriture depuis LiveKit Egress et la lecture depuis l’API.

Si la salle renvoie `invalid token` ou une erreur `401`, vérifiez que l’URL, la clé API et le secret proviennent du même projet LiveKit et que l’horloge du serveur est à jour. Redémarrez l’API après toute modification de configuration. Gardez ces valeurs dans le `.env` local; ne les placez jamais dans le frontend ou le dépôt Git.

Les routes `/api/live-sessions` exigent une authentification. La création, la modification, l’annulation, le démarrage et l’enregistrement sont réservés au formateur propriétaire du cours (ou à un administrateur). Les apprenants avec une inscription active reçoivent un jeton de salle uniquement lorsque le live est démarré. Les liens de replay sont présignés et expirent après cinq minutes. Les messages du chat transitent par LiveKit et ne sont pas conservés par l’application.

## Liste de test des cours

Le seeder `20261129173000-demo-pagination-courses.cjs` ajoute 18 formations
publiées et peut être relancé sans dupliquer les titres. Pour l’appliquer seul :

~~~bash
npx sequelize-cli db:seed --seed 20261129173000-demo-pagination-courses.cjs
~~~

Le catalogue affiche neuf formations par page. Avec les quatre cours publiés
déjà présents dans la base de démonstration, ces données permettent de parcourir
trois pages.

La route de diagnostic `GET /test/courses` est disponible uniquement hors production et nécessite un jeton d’accès Bearer. Elle accepte une
recherche dans le titre ou la description, et la pagination est configurable :

~~~text
GET http://localhost:3000/test/courses?page=1&per_page=2&search=node&category=1
Authorization: Bearer <access_token>
~~~

`page` est un entier supérieur ou égal à `1` (défaut : `1`). `per_page` est un entier
de `1` à `50` (défaut : `2`). `search` est facultatif et limité à 64 caractères.
`category` est un filtre facultatif : `1` ou `Dev` filtre les cours de développement,
`2` ou `Data` les cours de données, et `3` ou `other` les autres. Appliquez la
migration avec `npm run db:migrate`. La
réponse contient les cours dans `courses`, les informations de pagination dans `extra`
(`page`, `per_page`, `total` et `total_pages`) et l’utilisateur authentifié dans `user`
(`id`, `email`, `role`).

## Ajouter plusieurs étudiants à un cours

La route historique `POST /test/courses/:courseId/enrolers` (hors production uniquement) ajoute jusqu’à 100 étudiants actifs
existants, dont les comptes ont le rôle `learner`. Le corps contient leurs UUID dans
`student_ids`. L’ID du cours est fourni dans l’URL, pas dans le corps. Un enseignant
peut ajouter des étudiants uniquement à son propre cours; un administrateur peut le
faire pour n’importe quel cours. L’opération est atomique : si un étudiant est invalide
ou déjà inscrit, aucune inscription de la demande n’est conservée.

Exécutez `npm run db:migrate` puis `npm run db:seed` pour préparer la base et créer
trois comptes étudiants de démonstration. Un administrateur peut tester avec :

~~~bash
curl -i -X POST \
  http://localhost:3000/test/courses/UUID_DU_COURS/enrolers \
  -H "Authorization: Bearer VOTRE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "student_ids": [
      "00000000-0000-4000-8000-000000000101",
      "00000000-0000-4000-8000-000000000102",
      "00000000-0000-4000-8000-000000000103"
    ]
  }'
~~~

Remplacez `UUID_DU_COURS` par l’identifiant d’un cours existant et utilisez un jeton
Bearer récent d’un administrateur (ou du professeur propriétaire). En cas de succès,
l’API répond `201` avec `success: true` et un message indiquant le nombre d’étudiants
ajoutés. La relation plusieurs-à-plusieurs entre utilisateurs et cours est portée par
la table `enrollments`.

## Variables mail

En développement, MAIL_DRIVER=log affiche les liens de vérification et de reset dans le terminal. Pour un SMTP réel :

~~~env
MAIL_DRIVER=smtp
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=...
MAIL_PASSWORD=...
MAIL_FROM=FlexEdu <no-reply@example.com>
~~~

AUTH_EXPOSE_DEBUG_TOKENS=true ajoute les tokens à la réponse en développement pour faciliter Postman. Le démarrage de production refuse cette option.

`TRUST_PROXY=false` convient en local. Derrière un reverse proxy maîtrisé, indiquez le nombre exact de sauts de confiance (souvent `TRUST_PROXY=1`) afin que l’adresse IP et les limiteurs restent fiables. Les limites de connexion sont calculées par couple réseau/identité, ce qui permet à une classe de 30 apprenants de partager la même connexion Internet.

## Règles de jetons

- access token : court, signé, contient sub, sid, ver et type=access ;
- refresh token : long, signé, contient sid, jti et ver, une seule utilisation avant rotation ;
- base : seulement le SHA-256 du refresh token ;
- auth_version invalide immédiatement les anciens access tokens ;
- la rotation compare aussi ver à auth_version pour invalider les anciens refresh tokens ;
- un ancien refresh token réutilisé révoque sa famille.
- context_hash lie chaque token de vérification ou de reset à l’état visé du compte.

## Déploiement

~~~bash
npm ci
npm run build
NODE_ENV=production npm run db:migrate
npm prune --omit=dev
NODE_ENV=production npm start
~~~

TypeScript et `sequelize-cli` sont des dépendances de développement : la compilation et
les migrations doivent donc précéder `npm prune --omit=dev`. Configurez de vrais secrets
aléatoires, SMTP et MySQL avant le démarrage.

`npm run build` compile aussi le script de maintenance. `npm run auth:cleanup` reste donc
disponible après le prune ; `npm run auth:cleanup:dev` est la variante directe avec `tsx`.

## Passage à plusieurs instances

Le store des limiteurs est en mémoire, ce qui convient à l’atelier et à une instance unique.
Avant un déploiement horizontal, utilisez un store partagé comme Redis. Pour une plateforme
critique, regroupez aussi les mutations multi-tables dans des transactions MySQL et livrez les
e-mails via une outbox persistante.
### Données de démonstration

Après les migrations, définissez `SEED_DEFAULT_PASSWORD` (12 caractères minimum), puis lancez `npm run db:seed`. Le seeder `20261204000100-demo-curriculum` ajoute cinq formations francophones, quatre modules et un quiz par module, des leçons Markdown, des ressources PDF fictives explicitement marquées comme telles, des avis et des progressions de démonstration. Les seeders de démonstration refusent de s’exécuter avec `NODE_ENV=production`. N’utilisez pas ces comptes ni ces données en production.
