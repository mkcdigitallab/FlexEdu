# FlexEdu

Plateforme d'apprentissage avec un frontend React/Vite et une API Node.js/Express/TypeScript.

## Structure du dépôt

```text
FlexEdu/
├── frontend/                 # Application React + Vite
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── backend/                  # API Express + TypeScript + MySQL
│   ├── src/
│   ├── migrations/
│   ├── seeders/
│   └── package.json
├── guide.md
└── README.md
```

## Démarrer le backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

La documentation Swagger est disponible sur `http://localhost:3000/api/docs`.

Pour appliquer les migrations et les données de démonstration :

```bash
npm run db:migrate
npm run db:seed
```

## Démarrer le frontend

Dans un autre terminal :

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Le frontend démarre sur `http://localhost:5173`. L'URL de l'API se configure avec `VITE_API_URL` (par défaut `http://localhost:3000/api`).

## Lives avec LiveKit

Les paramètres LiveKit et le stockage S3 compatible restent exclusivement dans les variables d'environnement du backend. Les clés privées ne doivent jamais être exposées dans le frontend.

## Déploiement

Configurer le répertoire racine de chaque service selon sa partie :
- Frontend : `frontend`
- Backend : `backend`

Les commandes de build et de démarrage doivent être exécutées depuis le répertoire correspondant.
