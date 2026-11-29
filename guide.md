# Guide du flux de connexion

Ce guide suit une connexion telle qu'elle est implémentée dans le frontend, du
chargement de l'application à l'accès à une page protégée. Il décrit le code
présent dans ce dépôt ; le backend n'est pas inclus, donc son comportement exact
et son contrat OpenAPI restent à confirmer.

## Vue d'ensemble

```text
main.jsx
  └─ AuthProvider initialise l'état depuis localStorage
      └─ App déclare la route /login
          └─ Auth affiche le formulaire
              └─ submit() appelle login({ email, password })
                  └─ AuthContext.login()
                      └─ authApi.login()
                          └─ POST /auth/login
                      └─ enregistre data.access_token
              └─ redirection vers /my-courses
                  └─ Guard vérifie isAuthenticated
                      └─ Workspace s'affiche
```

## 1. Démarrage de l'application

Dans `src/main.jsx`, l'application est entourée de trois éléments :

- `StrictMode` de React, qui active des vérifications supplémentaires en
  développement.
- `BrowserRouter`, qui permet à React Router de gérer les URL.
- `AuthProvider`, qui rend l'état d'authentification disponible dans les
  composants.

`AuthProvider` appelle `getAccessToken()` au démarrage. Cette fonction lit la
clé `forma_access_token` dans `localStorage`. Si un jeton existe, le contexte
commence donc avec cet état ; le frontend ne vérifie pas à ce moment-là si le
jeton est encore valide auprès du serveur.

## 2. Affichage du formulaire

Dans `src/App.jsx`, `/login` affiche `<Auth mode="login" />`. Le composant
`Auth`, dans `src/pages/Auth.jsx`, détermine alors qu'il est en mode connexion.

Le formulaire conserve les champs dans son état React. Pour une connexion,
seules l'adresse e-mail et le mot de passe sont envoyés. Le navigateur vérifie
aussi les contraintes HTML des champs, notamment le format de l'e-mail et les
champs obligatoires.

Quand l'utilisateur soumet le formulaire :

1. `submit()` empêche le rechargement normal de la page.
2. Le bouton passe en état de chargement et les anciens messages d'erreur sont
   effacés.
3. Le composant appelle `login({ email, password })`, fourni par le contexte.

## 3. Appel du contexte et requête HTTP

`login()` est défini dans `src/context/AuthContext.jsx`. Il délègue la requête à
`authApi.login()` dans `src/services/api.js`.

La requête est construite comme suit :

```http
POST ${VITE_API_URL}/auth/login
Accept: application/json
Content-Type: application/json
```

Par défaut, `VITE_API_URL` vaut `http://localhost:3000/api`, soit
`http://localhost:3000/api/auth/login`. Le corps JSON contient :

```json
{
  "email": "adresse saisie",
  "password": "mot de passe saisi"
}
```

Si `VITE_API_URL` est défini dans l'environnement Vite, cette valeur remplace
l'URL par défaut.

La fonction commune `apiRequest()` :

- ajoute `Accept: application/json` ;
- ajoute `Content-Type: application/json` si la requête a un corps JSON ;
- ajoute `Authorization: Bearer <jeton>` si un jeton est déjà dans
  `localStorage` ;
- appelle `fetch()` et convertit la réponse JSON.

Ainsi, même l'appel de connexion peut inclure un ancien jeton s'il en existe
déjà un dans le stockage local.

## 4. Traitement de la réponse

Une réponse HTTP non réussie, ou un corps contenant `success: false`, est
transformé en `ApiError`. Le message et les détails viennent du format d'erreur
attendu par `apiRequest()` :

```json
{
  "success": false,
  "error": {
    "message": "Message à afficher",
    "code": "CODE_ERREUR",
    "details": {}
  },
  "request_id": "..."
}
```

Si le serveur est injoignable, `apiRequest()` produit un message de connexion au
serveur. Si la réponse est considérée comme réussie, `AuthContext.login()`
attend un jeton à cet emplacement :

```json
{
  "data": {
    "access_token": "...",
    "user": {
      "name": "Awa Diop",
      "role": "teacher"
    }
  }
}
```

Le code accepte `data.access_token` ou `data.token` pour le jeton, et
`data.user` ou `data.account` pour le profil. Le format exact du backend doit
être confirmé dans sa documentation OpenAPI. Si aucun jeton n'est présent,
`login()` lève une erreur et n'enregistre pas de nouvelle session.

## 5. Enregistrement de la session côté frontend

Lorsque le jeton est présent, `AuthContext.login()` :

1. l'enregistre dans `localStorage` sous `forma_access_token` ;
2. enregistre le profil sous `forma_user` lorsqu'il est retourné par le serveur ;
3. met à jour l'état React du contexte avec le jeton et le profil ;
4. retourne la réponse au formulaire.

Le contexte calcule ensuite `isAuthenticated` avec `Boolean(token)`. Ce
changement d'état met à jour les composants abonnés au contexte.
Au prochain chargement, le jeton et le profil sauvegardés sont relus du stockage
local. Le rôle utilisé par l'interface provient de `user.role` quand le backend
retourne un profil.

Le jeton est conservé dans `localStorage` : il survit donc au rechargement de
la page, mais tout JavaScript exécuté sur la même origine peut le lire. Cela
augmente l'impact potentiel d'une faille XSS. Une session basée sur un cookie
`HttpOnly`, `Secure` et `SameSite` peut être préférable si le backend la prend
en charge.

## 6. Redirection et accès aux pages protégées

Après la résolution de `login()`, `Auth.submit()` redirige vers
`/my-courses`. Cette route est enveloppée par `Guard` dans `src/App.jsx`.

`Guard`, dans `src/components/Guard.jsx`, vérifie d'abord
`isAuthenticated` :

- si la valeur est fausse, il redirige vers `/login` ;
- si elle est vraie, il affiche la page protégée.

La route `/my-courses` demande aussi un rôle `teacher` ou `admin`. `Guard`
compare ces rôles avec `role`, issu de `user.role`. Si le profil ou son rôle
est absent, ou si le rôle n'est pas autorisé, l'utilisateur est redirigé vers
`/enrollments`. Le backend doit également vérifier les permissions pour chaque
opération protégée.

L'en-tête dirige les formateurs et administrateurs vers `/my-courses`, et les
autres utilisateurs connectés vers `/enrollments`. Dans leur espace, les
formateurs et administrateurs retrouvent leurs cours, la création de cours et
le catalogue. Les apprenants retrouvent leurs inscriptions et le catalogue.
Le lien « Mes inscriptions » n'est pas proposé dans l'espace formateur, car la
route `/enrollments` affiche l'espace d'apprentissage et non les inscriptions
aux cours qu'il publie.

Dans les espaces protégés, la navigation de rôle est centralisée dans la barre
latérale, également affichée pendant la création d'un cours. L'en-tête conserve
le logo et les actions de session sans répéter les liens de navigation.

Pour les appels API effectués ensuite, `apiRequest()` relit le jeton depuis
`localStorage` et l'envoie dans l'en-tête :

```http
Authorization: Bearer <access_token>
```

## 7. En cas d'échec

Si une erreur survient pendant la connexion, `Auth.submit()` :

- affiche `err.message` dans le formulaire ;
- affiche les erreurs par champ si `err.details.fieldErrors` est fourni ;
- reste sur la page de connexion ;
- réactive le bouton dans le bloc `finally`.

Les messages réseau et serveur dépendent donc du format retourné par l'API.
L'absence de jeton est traitée comme une erreur, même si la réponse HTTP était
réussie.

## 8. Inscription et déconnexion

`/register` utilise le même composant `Auth` en mode inscription. Celui-ci
envoie le nom, l'e-mail, le mot de passe et sa confirmation à `register()`,
qui appelle `POST /auth/register`. Une inscription réussie affiche un message
et l'utilisateur peut ensuite ouvrir `/login`. L'inscription ne connecte pas
automatiquement l'utilisateur.

Dans l'en-tête, `logout()` supprime `forma_access_token` et `forma_user` du
stockage local et vide les états React du contexte. Toute route protégée
redirige alors vers `/login`.

## Fichiers à suivre dans le code

- `src/main.jsx` : montage de React, routeur et fournisseur d'authentification.
- `src/App.jsx` : routes `/login`, `/my-courses` et autres routes.
- `src/pages/Auth.jsx` : formulaire, soumission, messages et redirection.
- `src/context/AuthContext.jsx` : état du jeton et du profil, connexion,
  inscription et déconnexion.
- `src/services/api.js` : URL API, requête HTTP, erreurs et stockage du jeton.
- `src/components/Guard.jsx` : protection des routes.
- `src/components/Header.jsx` : affichage de l'état connecté et bouton de sortie.
