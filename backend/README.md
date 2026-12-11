# Millésime Auto — Backend

API REST du site Millésime Auto, développée avec Node.js, Express en ES
Modules, Prisma 6.19.3 et PostgreSQL hébergé sur Supabase.

Le backend gère :

- les véhicules neufs et d'occasion ;
- les images stockées dans Supabase Storage ;
- les véhicules mis en avant ;
- les avis clients et leur modération ;
- le formulaire de contact par e-mail ;
- l'authentification d'un administrateur unique.

Le frontend Next.js est indépendant et n'est pas modifié par ce projet.

## Prérequis

- Node.js compatible avec les dépendances du projet ;
- npm ;
- une base PostgreSQL Supabase accessible ;
- Prisma 6.19.3 ;
- un bucket Supabase Storage public nommé `vehicules` ;
- une configuration SMTP pour utiliser le formulaire de contact.

## Installation

```bash
npm install
```

Créer un fichier `.env` à la racine de `back-end/` avec des valeurs propres à
l'environnement. Ne jamais versionner ce fichier.

> Le fichier `.env.example` est prévu pour documenter les variables sans
> secret. Dans l'état Git actuellement audité, il est supprimé et doit être
> restauré avant de pouvoir utiliser `cp .env.example .env`.

## Variables d'environnement

### Application et CORS

```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:3000
```

`CORS_ORIGIN` accepte une liste d'origines séparées par des virgules. Les
origines doivent être explicites : le backend n'utilise pas `*`. Les cookies
sont autorisés avec `credentials: true`.

### PostgreSQL et Prisma

```env
DATABASE_URL="postgresql://USER:PASSWORD@POOLER_HOST:5432/DATABASE"
DIRECT_URL="postgresql://USER:PASSWORD@DIRECT_HOST:5432/DATABASE"
```

`DATABASE_URL` est utilisée par l'application et `DIRECT_URL` par Prisma pour
les opérations nécessitant une connexion directe.

### Supabase Storage

```env
SUPABASE_URL="https://PROJECT_REF.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="SERVER_ONLY_KEY"
SUPABASE_STORAGE_BUCKET=vehicules
```

La clé `SUPABASE_SERVICE_ROLE_KEY` est strictement réservée au backend et ne
doit jamais être exposée au frontend.

### Authentification administrateur

```env
JWT_SECRET="LONG_RANDOM_SECRET_AT_LEAST_32_CHARACTERS"
JWT_EXPIRES_IN="2h"
AUTH_COOKIE_NAME="millesime_admin_token"
AUTH_COOKIE_SAMESITE="lax"
AUTH_COOKIE_SECURE=false
```

En production, `JWT_SECRET` est obligatoire et doit contenir au moins
32 caractères. Le JWT est signé avec JOSE et placé dans un cookie HttpOnly.
Le cookie est Secure en production, son chemin est `/` et sa durée correspond
à celle de la session.

Avec un frontend sur une origine différente, le frontend doit envoyer les
cookies avec `credentials: "include"`. Si `SameSite=none` est utilisé,
`AUTH_COOKIE_SECURE=true` est obligatoire en production.

### SMTP

Ces variables sont utilisées par `POST /api/contact` :

```env
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="SMTP_USERNAME"
SMTP_PASSWORD="SMTP_PASSWORD"
CONTACT_RECIPIENT_EMAIL="garage@example.com"
CONTACT_FROM_EMAIL="noreply@example.com"
```

### Anciennes références Cloudinary

Les anciennes images peuvent encore contenir une référence Cloudinary. Les
nouvelles images utilisent Supabase Storage.

```env
CLOUDINARY_CLOUD_NAME="CLOUD_NAME"
CLOUDINARY_API_KEY="CLOUDINARY_API_KEY"
CLOUDINARY_API_SECRET="CLOUDINARY_API_SECRET"
```

Ne placer aucune valeur réelle dans la documentation ou dans Git.

## Démarrage

```bash
npm run dev
```

Ou en mode normal :

```bash
npm start
```

Le serveur se connecte à PostgreSQL avant d'accepter les requêtes. En
production, il refuse de démarrer si `JWT_SECRET` est absent ou invalide.
En développement, l'absence de ce secret désactive l'authentification et les
routes protégées restent inaccessibles.

## Prisma et migrations

Commandes utiles :

```bash
npx prisma validate
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
```

Le backend n'utilise pas `sequelize.sync()` et ne lance pas automatiquement
de modification du schéma au démarrage.

Les migrations présentes couvrent notamment :

- la séparation des véhicules neufs et d'occasion ;
- la table commune `ImagesVehicules` ;
- la table `AvisClients` et ses évolutions ;
- la table `Users` ;
- le renommage final de la colonne administrateur en `identifiant` ;
- `20261211150000_enforce_single_user`, qui ajoute un index PostgreSQL
  garantissant au maximum une ligne dans `Users`.

La migration `20261211150000_enforce_single_user` a été créée mais ne doit pas
être considérée comme appliquée à Supabase sans vérification de
`npx prisma migrate status`.

Ne jamais utiliser `prisma migrate reset` sur une base contenant des données.

## Modèle de données

### Véhicules

Les véhicules sont séparés dans deux tables :

- `VehiculesNeufs` ;
- `VehiculesOccasion`.

Les champs métier principaux sont `marque`, `modele`,
`anneeFabrication`, `typeCarburant`, `typeBoiteVitesse`, `kilometrageKm`,
`puissanceCh`, `couleur`, `nombrePortes`, `nombrePlaces`, `prixHt`, les
statuts, `estMisEnAvant` et `description`.

Les valeurs autorisées sont :

- `typeCarburant` : `ESSENCE`, `DIESEL`, `HYBRIDE`, `ELECTRIQUE`, `GPL`,
  `AUTRE` ;
- `typeBoiteVitesse` : `MANUELLE`, `AUTOMATIQUE` ;
- `statutCommercial` : `DISPONIBLE`, `RESERVE`, `VENDU` ;
- `statutApprovisionnement` : `EN_STOCK`, `SUR_COMMANDE`.

### Images

Les images sont conservées dans `ImagesVehicules`. Chaque image appartient à
un véhicule neuf ou à un véhicule d'occasion. Les relations PostgreSQL sont
en cascade lors de la suppression d'un véhicule.

Les métadonnées comprennent notamment : `url`, `storagePath`,
`cloudinaryPublicId`, `texteAlternatif`, `estPrincipale` et
`ordreAffichage`.

### Avis clients

`AvisClients` contient `nom`, `prenom`, `telephone`, `email` facultatif,
`lieu`, `commentaire` facultatif, `note` facultative, `statut`, `refuseAt` et
les timestamps.

Un avis doit contenir un commentaire, une note, ou les deux. Une note doit
être comprise entre 1 et 5 par incrément de 0,5. Les nouveaux avis sont
toujours `EN_ATTENTE`.

### Administrateur

`Users` contient un seul compte administrateur :

- `id` ;
- `identifiant` unique ;
- `passwordHash` Argon2id ;
- `createdAt` et `updatedAt`.

Il n'existe pas d'inscription publique.

## Création du compte administrateur

Le compte initial est créé uniquement depuis le terminal :

```bash
npm run create-admin
```

Le script :

- refuse la création si un utilisateur existe déjà ;
- demande un identifiant ;
- saisit le mot de passe sans l'afficher ;
- demande une confirmation ;
- impose au moins 12 caractères ;
- utilise Argon2id ;
- n'enregistre jamais le mot de passe en clair.

Il n'existe aucune route HTTP de création d'utilisateur.

## Authentification administrateur

### Connexion

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "identifiant": "ADMIN_IDENTIFIANT",
  "password": "MOT_DE_PASSE"
}
```

La route vérifie le mot de passe Argon2id, crée un JWT de deux heures et le
place dans un cookie HttpOnly. Le JWT n'est jamais renvoyé dans le JSON.
La route est limitée à 5 tentatives par IP sur 15 minutes.

### Session

```http
GET /api/auth/me
```

Cette route nécessite le cookie de session et renvoie uniquement l'identifiant
non sensible et l'identifiant numérique de l'administrateur.

### Déconnexion

```http
POST /api/auth/logout
```

La route supprime le cookie de session.

## Routes API

### Santé

```http
GET /api/health
```

Réponse `200` :

```json
{
  "status": "ok",
  "service": "millesime-auto-api"
}
```

### Véhicules neufs

Préfixe : `/api/vehicules/neufs`

| Méthode | Endpoint | Accès | Fonction |
|---|---|---|---|
| GET | `/api/vehicules/neufs` | Public | Liste filtrée et paginée |
| GET | `/api/vehicules/neufs/:id` | Public | Détail avec images |
| POST | `/api/vehicules/neufs` | Admin | Création avec 0 à 10 images |
| PUT | `/api/vehicules/neufs/:id` | Admin | Modification partielle |
| DELETE | `/api/vehicules/neufs/:id` | Admin | Suppression et nettoyage |

### Véhicules d'occasion

Préfixe : `/api/vehicules/occasions`

| Méthode | Endpoint | Accès | Fonction |
|---|---|---|---|
| GET | `/api/vehicules/occasions` | Public | Liste filtrée et paginée |
| GET | `/api/vehicules/occasions/:id` | Public | Détail avec images |
| POST | `/api/vehicules/occasions` | Admin | Création avec 0 à 10 images |
| PUT | `/api/vehicules/occasions/:id` | Admin | Modification partielle |
| DELETE | `/api/vehicules/occasions/:id` | Admin | Suppression et nettoyage |

Les anciennes routes génériques `/api/vehicules` et
`/api/vehicules/:id/images` n'existent plus.

### Création d'un véhicule

Sans image, utiliser JSON :

```http
POST /api/vehicules/neufs
Content-Type: application/json
Cookie: millesime_admin_token=...
```

```json
{
  "marque": "Renault",
  "modele": "Megane E-Tech",
  "anneeFabrication": 2025,
  "typeCarburant": "ELECTRIQUE",
  "typeBoiteVitesse": "AUTOMATIQUE",
  "prixHt": 32000,
  "estMisEnAvant": true
}
```

Avec images, utiliser `multipart/form-data` et répéter le champ fichier
`images` entre 1 et 10 fois. Les formats autorisés sont JPEG, JPG, PNG et
WEBP, avec une limite de 5 Mo par fichier. Le champ historique `image` reste
accepté pour une seule image.

Les images sont stockées selon le format :

```text
neufs/<vehiculeId>/<uuid>.<extension>
occasions/<vehiculeId>/<uuid>.<extension>
```

La première image est principale et reçoit `ordreAffichage: 0`.

### Filtres des listes de véhicules

Les paramètres réellement validés sont :

| Paramètre | Fonction |
|---|---|
| `marque` | Recherche textuelle |
| `modele` | Recherche textuelle |
| `typeCarburant` | Filtre exact |
| `typeBoiteVitesse` | Filtre exact |
| `statutCommercial` | Filtre exact |
| `statutApprovisionnement` | Filtre exact |
| `prixMin`, `prixMax` | Bornes sur `prixHt` |
| `anneeMin`, `anneeMax` | Bornes sur l'année |
| `kilometrageMin`, `kilometrageMax` | Bornes sur le kilométrage |
| `page` | Page, défaut `1` |
| `limit` | De `1` à `100`, défaut `10` |
| `tri` | `prix`, `annee`, `kilometrage`, `dateCreation` |
| `ordre` | `ASC` ou `DESC` |

Exemple :

```http
GET /api/vehicules/occasions?marque=Peugeot&typeCarburant=ESSENCE&prixMax=20000&page=1&limit=10
```

Les filtres sont combinés avec `AND`. Une recherche sans résultat renvoie
`200` avec une liste vide.

### Images des véhicules

Les routes sont séparées par catégorie :

```text
/api/vehicules/neufs/:vehiculeId/images
/api/vehicules/occasions/:vehiculeId/images
```

| Méthode | Suffixe | Accès | Fonction |
|---|---|---|---|
| GET | `/images` | Public | Liste des images |
| POST | `/images` | Admin | Ajout multipart du fichier `image` |
| GET | `/images/:imageId` | Public | Détail d'une image |
| PUT | `/images/:imageId` | Admin | Modification des métadonnées |
| DELETE | `/images/:imageId` | Admin | Suppression Storage et PostgreSQL |

Le POST utilise `multipart/form-data`. Le fichier doit être envoyé dans le
champ `image`. Les métadonnées facultatives sont `texteAlternatif`,
`ordreAffichage` et `estPrincipale`.

Une seule image principale est conservée par véhicule. Lorsqu'une image
principale est supprimée, une autre image est automatiquement promue.

### Véhicules mis en avant

```http
GET /api/accueil/vehicules
```

Cette route publique rassemble les véhicules neufs et d'occasion dont
`estMisEnAvant=true`. Les images sont renvoyées dans `images`, avec l'image
principale en premier, puis `ordreAffichage` et `id`.

Si aucun véhicule n'est sélectionné :

```json
{ "vehicules": [] }
```

### Avis clients publics

```http
GET /api/avis
POST /api/avis
```

`GET` retourne uniquement les avis `APPROUVE` et n'expose pas le téléphone,
l'e-mail, le statut, `updatedAt` ni `refuseAt`.

`POST` accepte `nom`, `prenom`, `telephone`, `lieu`, et un `commentaire`, une
`note`, ou les deux. L'e-mail est facultatif. Le statut envoyé par le client
est refusé et tout avis est enregistré `EN_ATTENTE`. La route est limitée à
5 requêtes par IP sur 15 minutes et conserve le honeypot prévu par le
validateur.

### Modération des avis

| Méthode | Endpoint | Accès | Fonction |
|---|---|---|---|
| GET | `/api/admin/avis` | Admin | Liste tous les avis, avec filtre de statut |
| PATCH | `/api/admin/avis/:id/statut` | Admin | Définit `APPROUVE` ou `REFUSE` |

La protection est appliquée par `requireAdmin` au niveau du routeur.
Les avis refusés depuis au moins quatre jours sont nettoyés automatiquement
par le job démarré avec le serveur.

### Contact

```http
POST /api/contact
Content-Type: application/json
```

Champs obligatoires : `nom`, `email`, `sujet`, `message`.
Champ facultatif : `telephone`. Le champ honeypot `website` doit rester vide.

La route est limitée à 5 requêtes par IP sur 15 minutes et utilise Nodemailer.
Elle renvoie `503` si SMTP n'est pas configuré ou indisponible.

## Stockage des images

Les nouvelles images sont envoyées par le backend vers le bucket Supabase
Storage `vehicules`. PostgreSQL conserve l'URL publique et le `storagePath`.

Les anciennes références Cloudinary restent supportées pour la suppression
des images historiques. Aucune migration automatique des anciennes images
Cloudinary n'est effectuée.

## Tests et commandes utiles

```bash
npm test
npx prisma validate
npx prisma generate
npx prisma migrate status
```

Les tests HTTP fonctionnels nécessitent un serveur PostgreSQL accessible, un
compte administrateur initial, les variables Supabase et un bucket Storage
configuré. Les migrations ne doivent être appliquées qu'après vérification de
leur état et validation de l'environnement cible.
