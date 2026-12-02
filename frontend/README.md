# FlexEdu — Frontend

Application React 19 + TypeScript strict + Vite SWC. Le frontend consomme l'API Express située dans `../backend`.

## Installation

```bash
cp .env.example .env
npm install
npm run dev
```

## Modes API

- `VITE_API_MODE=real` (défaut) : utilise le backend indiqué par `VITE_API_URL`.
- `VITE_API_MODE=mock` : active MSW en développement pour les parcours publics, l'authentification de démonstration, les inscriptions et les leçons.

## Vérification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Variables

- `VITE_API_URL` : base publique de l'API (défaut : http://localhost:3000/api).
- `VITE_AUTH_MODE` : `body` pour le refresh token géré par le backend actuel, `cookie` pour une future session par cookie httpOnly.
- `VITE_API_MODE` : `real` ou `mock`.

Définissez `SITE_URL` dans l'environnement de production pour générer le sitemap avec le bon domaine. Aucune clé LiveKit ou clé privée ne doit être ajoutée à une variable `VITE_*`. Le service worker met uniquement en cache les assets statiques ; aucune réponse d'API authentifiée n'est mise en cache.
