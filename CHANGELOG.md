# Changelog

## Unreleased — backend hardening

### Added
- Stable bulk enrollment endpoint: `POST /api/courses/:courseId/enrollments/bulk`.
- Soft cancellation of an active enrollment and reactivation when the learner enrolls again.
- Admin access to the course listing at `GET /api/courses/mine`, with optional `teacher_id` filter.
- Logical course archiving at `DELETE /api/courses/:id`, with active-enrollment protection for teachers.
- Course publication is blocked until at least one lesson is published.
- Lesson position allocation is serialized by a transaction and protected by a unique `(course_id, position)` index.
- OpenAPI now documents the LiveKit session, join-request, participant-control and recording routes.
- Public preview lessons can be consulted without enrollment; non-preview lesson content remains hidden until enrollment.
- Learner enrollment listings now include batched progress percentage, completed/total lesson counts and last completed lesson ID.
- Added structured course modules with a reversible migration that groups existing lessons by their legacy `module_title`, while keeping that field in lesson responses.
- Normalized course categories into a `categories` table, backfilled `courses.category_id`, exposed public listing and admin CRUD, and kept legacy category values as accepted input aliases.
- Enriched lessons with unique slugs, lesson types and Markdown format; dangerous HTML elements, event attributes and JavaScript URLs are stripped before persistence.
- Added atomic lesson ordering and safe draft duplication endpoints.
- Added detailed enrollment progress by module/lesson, current/next lesson and remaining duration, plus persisted video resume positions with sequential-access checks.
- Added verifiable completion certificates with idempotent issuance, learner-owned PDF downloads and a public verification endpoint that exposes only learner name, course title, issue date and validity.
- Added private S3-compatible presigned uploads, MIME/size allow-list, server-side object verification, lesson resource records, owner-controlled deletion and five-minute enrolled-only download URLs.
- Added owner/admin paginated course student listing with search, enrollment status and aggregated progress.
- Added public teacher profiles with published course listings, optional presigned avatar URLs, editable biography and owner-scoped avatar keys.
- Added moderated course reviews (one per enrolled learner), author editing/deletion, admin moderation and SQL-subquery rating aggregates in course JSON.
- Added idempotent course-completion certificates, private learner downloads as PDF, and public verification by non-guessable code.
- Added public teacher profiles with short-lived avatar URLs and a verified-teacher self-service profile/biography/avatar update flow.
- Added teacher and admin dashboards at `/api/teacher/stats` and `/api/admin/stats`: course-level enrollment/review/quiz metrics, completion rate, unfinished lessons, paid-order totals, top courses and monthly enrollment trends. Legacy `/api/dashboard/*` aliases are retained.
- Added quiz authoring, ordered questions/options, server-side scoring, attempt limits, shuffled learner questions, answer-key privacy, and lesson/module quiz gates.
- Added a French demo curriculum seeder with five courses, four modules and one five-question quiz per module, 60+ lessons, preview lessons, sample progress, reviews, a demo certificate and clearly marked fictitious S3 resources.
- Added reversible orders, payments and coupons tables as the persistence foundation for future payment adapters.
- Added owner/admin module CRUD, atomic module ordering and a curriculum endpoint with duration totals and preview/sequential-access masking.
- Automatic enrollment completion in the same transaction as the final published lesson completion.
- Optional payment-provider contract and a local mock adapter, plus orders/payments/coupons persistence. No real payment provider is connected; payments remain disabled by default.
- Backend Docker image, Docker Compose stack and GitHub Actions validation workflow.
- Reversible migration expanding course titles to 160 characters.

### Security and reliability
- LiveKit track source constants aligned with the installed SDK.
- Demo/test routes are mounted only outside production.
- Demo user seeding is blocked in production and requires `SEED_DEFAULT_PASSWORD` (12 characters minimum).
- CORS supports comma-separated allowed origins through `CORS_ORIGINS`.
- Verified email is required to create a course and enroll in a course.
- Concurrent duplicate enrollments are translated into a conflict response.

### Environment variables
- `CORS_ORIGINS`: additional allowed frontend origins, comma-separated.
- `SEED_DEFAULT_PASSWORD`: required to seed demo users outside production.
- `PAYMENTS_ENABLED`: defaults to `false`.
- `PAYMENT_PROVIDER`: defaults to `mock`; mock is forbidden when payments are enabled in production.
- `UPLOAD_S3_BUCKET`, `UPLOAD_S3_REGION`, `UPLOAD_S3_ACCESS_KEY`, `UPLOAD_S3_SECRET_KEY`, `UPLOAD_S3_ENDPOINT`: private S3-compatible lesson resources.
- `UPLOAD_MAX_BYTES`: upload limit (10 MiB default, 100 MiB maximum).

### Breaking changes
- The default database names are now `flexedu` and `flexedu_test`. Existing deployments are **not renamed automatically**. Keep the existing `DB_NAME` / `DB_TEST_NAME` values in their environment to continue using existing databases; plan any database rename separately with a backup and explicit operational migration.
- The historical bulk-enrollment endpoint `POST /test/courses/:courseId/enrolers` is deprecated and is unavailable in production. Use `POST /api/courses/:courseId/enrollments/bulk`.
- Course title validation and the database column now allow up to 160 characters. The down migration restores the 64-character limit and may fail if a title longer than 64 characters remains.

### Not yet delivered
Le périmètre complet du prompt n’est pas encore entièrement livré. Restent notamment : discussions et modération des fils, notifications avec préférences et outbox e-mail persistante, store Redis optionnel pour les rate limits, adaptateurs de paiement réels et webhooks signés, tests d’intégration Supertest/MySQL du parcours complet, tests de migration sur données historiques réelles, parité exhaustive entre toutes les routes Express et OpenAPI, et mesure de couverture ≥ 80 %. La CI exécute le typecheck, les tests, le build, les migrations MySQL, leur rollback/réapplication, les seeders, l’audit de production et la construction Docker.