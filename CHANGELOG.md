# Changelog

## Unreleased

### Breaking changes
- La base MySQL recommandée passe de `cours_alygne_auth` à `flexedu`. Les bases existantes restent utilisables en conservant `DB_NAME=cours_alygne_auth`.
- La marque de configuration par défaut devient `FlexEdu`.
- `CORS_ORIGINS` accepte désormais une liste d'origines séparée par des virgules.

### Added
- Limite du titre des cours à 160 caractères.
- Migration ajoutant `lessons.is_preview`.
- Archivage logique des cours via `DELETE /api/courses/:id`.
- Publication refusée lorsqu'il n'existe aucune leçon publiée.
- Dockerfiles backend/frontend et `docker-compose.yml`.
- Seeders de démonstration bloqués en production et configurables via `SEED_DEFAULT_PASSWORD`.
