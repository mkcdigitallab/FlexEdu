# Guide du flux d'authentification FlexEdu

Ce guide décrit le flux réel de l'API backend. Les routes sont préfixées par `/api` et les exemples utilisent le serveur local `http://localhost:3000`.

## 1. Création de compte et vérification d'e-mail

`POST /api/auth/register` reçoit `name`, `email`, `password` et `password_confirmation`. Le compte est créé avec le rôle `learner`. L'API envoie un lien de vérification et renvoie une paire de jetons ainsi que `verification_required: true`.

En développement, `MAIL_DRIVER=log` affiche le lien dans les journaux. `AUTH_EXPOSE_DEBUG_TOKENS=true` peut exposer le jeton de vérification dans la réponse locale ; cette option est interdite en production.

La vérification se fait avec `POST /api/auth/email/verify` et le corps `{ "token": "..." }`. L'inscription à une formation et la création d'un cours exigent désormais une adresse vérifiée.

## 2. Connexion et paire de jetons

`POST /api/auth/login` reçoit l'e-mail et le mot de passe. En cas de succès, l'API renvoie le profil, un `access_token`, un `refresh_token`, le type Bearer, la durée de vie et l'identifiant de session.

- L'access token est court (15 minutes par défaut) et sert dans `Authorization: Bearer <access_token>`.
- Le refresh token est plus long (7 jours par défaut) et ne doit pas être envoyé comme access token.
- Les refresh tokens bruts ne sont pas stockés en base : seul leur hash SHA-256 est conservé.

## 3. Accès à une route protégée

Exemple :

```http
GET /api/auth/me
Authorization: Bearer <access_token>
```

Le middleware vérifie la signature et l'expiration du JWT, retrouve l'utilisateur, vérifie que le compte est actif, compare `auth_version` et confirme que la session est toujours active. Il construit ensuite `request.auth` (identifiant, rôle, e-mail, session et date de vérification).

Les permissions sont cumulatives : `authenticate` identifie l'utilisateur, `authorize('teacher', 'admin')` contrôle le rôle, et `requireVerifiedEmail` impose la vérification de l'adresse.

## 4. Renouvellement et rotation

Quand l'access token expire, le client appelle `POST /api/auth/refresh` avec `{ "refresh_token": "..." }`.

Le serveur vérifie le refresh token et son enregistrement, puis effectue une rotation atomique : l'ancien jeton est marqué comme remplacé et un nouveau refresh token est créé. Le client doit remplacer immédiatement les deux jetons avec la nouvelle paire.

Un ancien refresh token réutilisé est considéré comme un signe de compromission : la famille de session est révoquée. La modification du mot de passe, la déconnexion globale ou un changement d'état de sécurité invalide aussi les sessions concernées.

## 5. Déconnexion

- `POST /api/auth/logout` reçoit le refresh token et révoque sa famille.
- `POST /api/auth/logout-all` exige un access token et révoque toutes les sessions de l'utilisateur.
- `GET /api/auth/sessions` liste les sessions.
- `DELETE /api/auth/sessions/:sessionId` révoque une session précise.

Le client doit supprimer les jetons locaux après une déconnexion réussie.

## 6. Récupération du mot de passe

1. `POST /api/auth/forgot-password` reçoit l'adresse e-mail.
2. Le serveur répond de manière générique afin de ne pas révéler si le compte existe.
3. Le lien utilise un jeton à usage unique et à durée limitée.
4. `POST /api/auth/reset-password` reçoit `token`, `password` et `password_confirmation`.

Les jetons à usage unique sont stockés sous forme hachée et invalidés après utilisation.

## 7. Format des réponses et erreurs

Les réponses réussies suivent `{ success: true, data, meta? }`. Les erreurs suivent le format commun :

```json
{
  "success": false,
  "error": { "code": "INVALID_CREDENTIALS", "message": "..." },
  "request_id": "..."
}
```

Le `request_id` permet de retrouver l'événement dans les journaux sans y exposer les mots de passe ou les jetons.

## 8. Configuration de sécurité

Variables essentielles :

- `JWT_ACCESS_SECRET` et `JWT_REFRESH_SECRET` : deux secrets aléatoires distincts d'au moins 32 caractères.
- `MAIL_DRIVER=smtp` et les paramètres SMTP en production.
- `FRONTEND_URL` et `CORS_ORIGINS` pour les origines autorisées.
- `TRUST_PROXY` uniquement si l'API est derrière un reverse proxy connu.
- `AUTH_EXPOSE_DEBUG_TOKENS=false` en production.

Documentation interactive : `/api/docs`.
