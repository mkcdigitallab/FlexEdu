# FlexEdu

FlexEdu est une plateforme e-learning. Le dépôt contient actuellement l'API backend Node.js, TypeScript et Express, avec MySQL, Sequelize, authentification JWT, gestion des formations, leçons, inscriptions et classes en direct via LiveKit.

## Structure

```text
FlexEdu/
├── backend/                  # API Express + TypeScript + MySQL
│   ├── src/
│   ├── migrations/
│   ├── seeders/
│   ├── Dockerfile
│   └── package.json
├── docs/                     # Documentation technique et API
├── docker-compose.yml
└── README.md
```

## Démarrer en local

```bash
cd backend
cp .env.example .env
npm ci
npm run db:create
npm run db:migrate
npm run dev
```

Swagger : http://localhost:3000/api/docs  
Santé API : http://localhost:3000/api/health

Pour charger les données de démonstration, définissez d'abord `SEED_DEFAULT_PASSWORD` (12 caractères minimum) dans `.env`, puis exécutez `npm run db:seed`. Les seeders de démonstration sont refusés en production.

## Documentation

- Guide d'authentification : [docs/guide.md](docs/guide.md)
- Contrat de paiement mock : [docs/payment-provider.md](docs/payment-provider.md)
- Collection Postman : [docs/FlexEdu.postman_collection.json](docs/FlexEdu.postman_collection.json)
- Documentation OpenAPI : `/api/docs` lorsque l'API est démarrée.

## Validation

Depuis `backend/` :

```bash
npm run typecheck
npm test
npm run build
npm run validate
npm audit --omit=dev
```

## Docker

Copiez `.env.example` vers `.env` à la racine et `backend/.env.example` vers `backend/.env`. Définissez le même `DB_PASSWORD` dans les deux fichiers (Compose l'utilise pour initialiser MySQL, l'API le lit depuis `backend/.env`), puis lancez `docker compose up --build -d`. Le service `migrate` applique les migrations avec les dépendances de développement avant que l'API ne démarre. Consultez `backend/README.md` pour les déploiements hors Docker.

## Déploiement

Déployez le backend depuis le dossier `backend`. Configurez les secrets JWT, SMTP, MySQL, CORS et LiveKit dans l'environnement du service. N'exposez jamais les secrets LiveKit, SMTP ou S3 au navigateur.
