# FlexEdu — Frontend

Application React 19 + TypeScript + Vite. Le frontend consomme l'API Express située dans ../backend.

## Installation

```bash
cp .env.example .env
npm install
npm run dev
```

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

Aucune clé LiveKit ou clé privée ne doit être ajoutée à une variable `VITE_*`.
