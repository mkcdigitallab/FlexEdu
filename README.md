# Forma — plateforme d'apprentissage

Frontend React + Vite en JavaScript, React Router, Fetch natif et CSS personnalisé.

## Installation
```bash
cp .env.example .env
npm install
npm run dev
```
Le frontend doit tourner sur http://localhost:5173 ; configurez le backend avec FRONTEND_URL=http://localhost:5173.

## Écrans
- Accueil éditorial statique et responsive
- Catalogue dynamique depuis l'API, avec recherche et pagination
- Parcours pédagogiques organisés par modules, progression sauvegardée et leçons déverrouillées dans l'ordre
- Inscription et connexion
- États de chargement, erreurs générales et erreurs par champ

## API
L'URL de l'API se configure avec `VITE_API_URL` (par défaut `http://localhost:3000/api`). La connexion et l'inscription utilisent `/auth/login` et `/auth/register`. Le catalogue utilise `GET /courses` avec les paramètres de recherche, de niveau et de pagination. La page d'accueil reste statique et utilise uniquement ses exemples de présentation.

## Lives avec LiveKit
Seuls les formateurs peuvent planifier et démarrer un live pour une formation publiée. L’accès normal est réservé aux apprenants inscrits. Le formateur peut aussi choisir un lien public avec entrée directe ou un lien public avec salle d’attente et validation manuelle des demandes. Le lien public exige un compte FlexEdu connecté; il est renouvelable et l’ancien lien est invalidé. La salle propose audio, vidéo et chat temporaire. Le formateur peut démarrer/arrêter l'enregistrement; les replays sont conservés dans un bucket S3 compatible privé.

Configurez les clés LiveKit et S3 dans `backend-socle-auth-node/.env` à partir de `.env.example`, puis appliquez les migrations avec `cd backend-socle-auth-node && npm run db:migrate`. Les clés API LiveKit et S3 ne doivent jamais être ajoutées au frontend. Après migration et configuration, lancez le backend puis le frontend. Les liens de replay sont temporaires et réservés aux formateurs et apprenants inscrits.

## Parcours des leçons
Les formateurs regroupent leurs leçons par module et définissent leur ordre depuis la page de formation. Pour les apprenants inscrits, seule la prochaine leçon est accessible; la progression est enregistrée par l'API et déverrouille l'étape suivante après validation. Appliquez toutes les migrations du backend avant de publier cette mise à jour.

## Sécurité
Le jeton d'accès est conservé dans localStorage pour cette version de travail. Tout script exécuté sur la même origine peut le lire en cas de faille XSS. En production, privilégier un cookie HttpOnly/Secure/SameSite si le backend le prend en charge. Aucun mot de passe n'est stocké.
