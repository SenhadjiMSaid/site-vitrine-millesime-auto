# Millésime Auto — Backend

Backend REST du site Millésime Auto, développé avec Node.js, Express, Prisma et PostgreSQL.

Le projet utilise les modules ES (`import` / `export`).

## Prérequis

- Node.js 20 ou version compatible ;
- npm ;
- PostgreSQL disponible ;
- un projet Supabase avec Storage pour les nouvelles images ;
- un compte SMTP pour le formulaire de contact.

## Installation

Depuis ce dossier :

```bash
npm install
```

## Variables d'environnement

Créer un fichier `.env` à la racine du backend. Ne jamais le versionner.

### Application et PostgreSQL

```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:3000

DATABASE_URL=postgresql://utilisateur:mot_de_passe@hote:5432/nom_base
DB_SSL=true
DB_SSL_REJECT_UNAUTHORIZED=true
DB_SSL_CA=
```

Pour Supabase, `DATABASE_URL` doit contenir l'URL PostgreSQL fournie par
Supabase. Ne jamais committer cette URL avec son vrai mot de passe. `DB_SSL`
est activé par défaut par le backend lorsqu'il est absent, mais il est
recommandé de le déclarer explicitement.

### Supabase Storage et anciennes images Cloudinary

Les nouvelles images sont envoyées vers le bucket Supabase Storage `vehicules` :

```env
SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=vehicules
```

La clé `SUPABASE_SERVICE_ROLE_KEY` reste uniquement côté backend. Les anciennes
images peuvent encore utiliser Cloudinary :

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

L'absence de ces variables n'empêche pas le démarrage du serveur. Elle provoque
une erreur contrôlée lors d'un upload ou d'une suppression Cloudinary.

### SMTP et formulaire de contact

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
CONTACT_RECIPIENT_EMAIL=
CONTACT_FROM_EMAIL=
```

Sans configuration SMTP, la route de contact renvoie une erreur contrôlée lors
de l'envoi.

## Démarrage

Mode développement avec redémarrage automatique :

```bash
npm run dev
```

Mode normal :

```bash
npm start
```

Le serveur écoute par défaut sur `http://localhost:4000`.

Au démarrage, le backend :

1. charge les variables d'environnement ;
2. se connecte à PostgreSQL ;
3. vérifie la connexion Prisma ;
4. démarre Express si ces opérations réussissent.

Les changements de structure PostgreSQL sont réalisés avec Prisma Migrations.
Le serveur ne modifie pas automatiquement le schéma au démarrage.

## Vérification de santé

```http
GET /api/health
```

Réponse attendue :

```json
{
  "status": "ok",
  "service": "millesime-auto-api"
}
```

## Routes principales

Toutes les réponses sont au format JSON. Sauf indication contraire, le
frontend doit traiter toute réponse dont le statut est supérieur ou égal à
400 comme une erreur.

### 1. Santé de l'API

```http
GET /api/health
```

Cette route vérifie que l'application Express répond. Elle ne remplace pas un
test détaillé de chaque service métier.

Réponse `200` :

```json
{
  "status": "ok",
  "service": "millesime-auto-api"
}
```

### 2. Véhicules

Préfixe : `/api/vehicules`

#### Lister les véhicules

```http
GET /api/vehicules
```

Paramètres de requête facultatifs :

| Paramètre | Type | Fonctionnement |
|---|---|---|
| `reference` | texte | Recherche partielle dans la référence. |
| `marque` | texte | Recherche partielle dans la marque. |
| `modele` | texte | Recherche partielle dans le modèle. |
| `typeVehicule` | enum | `NEUF`, `OCCASION`, `-5ANS`, `-3ANS`. |
| `typeCarburant` | enum | `ESSENCE`, `DIESEL`, `HYBRIDE`, `ELECTRIQUE`, `GPL`, `AUTRE`. |
| `typeBoiteVitesse` | enum | `MANUELLE` ou `AUTOMATIQUE`. |
| `statutCommercial` | enum | `DISPONIBLE`, `RESERVE` ou `VENDU`. |
| `statutApprovisionnement` | enum | `EN_STOCK` ou `SUR_COMMANDE`. |
| `prixMin`, `prixMax` | nombre | Bornes inclusives appliquées à `prixHt`. |
| `anneeMin`, `anneeMax` | entier | Bornes inclusives appliquées à `anneeFabrication`. Minimum : 1900. |
| `kilometrageMin`, `kilometrageMax` | entier | Bornes inclusives appliquées à `kilometrageKm`. Minimum : 0. |
| `page` | entier | Page demandée, défaut `1`. |
| `limit` | entier | Résultats par page, de `1` à `100`, défaut `10`. |
| `tri` | enum | `prix`, `annee`, `kilometrage` ou `dateCreation`. |
| `ordre` | enum | `ASC` ou `DESC`, défaut `DESC`. |

Les filtres sont combinés avec `AND`. Exemple : une recherche par marque,
carburant et prix retourne uniquement les véhicules qui respectent les trois
conditions.

Les recherches de texte sont partielles et la casse dépend de la collation
PostgreSQL. Les paramètres absents ne filtrent pas les résultats. Les paramètres
numériques invalides, les enums inconnus et la pagination incorrecte renvoient
`400`.

Exemple :

```http
GET /api/vehicules?marque=Renault&typeCarburant=DIESEL&prixMax=20000&page=1&limit=10
```

Réponse `200` :

```json
{
  "vehicules": [
    {
      "id": 4,
      "reference": "MA-001",
      "marque": "Renault",
      "modele": "Clio",
      "estMisEnAvant": false
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

Une recherche sans résultat renvoie `200` avec `vehicules: []`.

#### Consulter un véhicule

```http
GET /api/vehicules/:id
```

- `id` doit être un entier positif ;
- réponse `200` : `{ "vehicule": { ... } }` avec les images du véhicule ;
- réponse `400` : identifiant invalide ;
- réponse `404` : véhicule inexistant ;
- réponse `500` : erreur serveur ou base de données.

Exemple :

```http
GET /api/vehicules/4
```

#### Créer un véhicule

```http
POST /api/vehicules
Content-Type: application/json
```

Champs obligatoires : `reference`, `marque`, `modele`, `typeVehicule`,
`anneeFabrication`, `typeCarburant`, `typeBoiteVitesse` et `prixHt`.

Champs facultatifs : `kilometrageKm`, `puissanceCh`, `couleur`, `nombrePortes`,
`nombrePlaces`, `statutCommercial`, `statutApprovisionnement`, `estMisEnAvant`
et `description`.

Exemple :

```json
{
  "reference": "MA-001",
  "marque": "Renault",
  "modele": "Clio",
  "typeVehicule": "OCCASION",
  "anneeFabrication": 2023,
  "typeCarburant": "DIESEL",
  "typeBoiteVitesse": "MANUELLE",
  "kilometrageKm": 35000,
  "prixHt": 15000,
  "estMisEnAvant": false,
  "description": "Véhicule disponible."
}
```

Réponses :

- `201` : véhicule créé avec la propriété `vehicule` ;
- `400` : champ obligatoire absent, valeur invalide ou enum incorrect ;
- `409` : la référence existe déjà ;
- `500` : erreur serveur.

La référence est unique. `estMisEnAvant` vaut `false` par défaut si le champ
n'est pas fourni.

#### Modifier un véhicule

```http
PUT /api/vehicules/:id
Content-Type: application/json
```

La modification est partielle : un ou plusieurs champs peuvent être envoyés.
Le corps ne peut pas être vide.

Exemple pour sélectionner un véhicule :

```json
{
  "estMisEnAvant": true
}
```

Réponses : `200` si la modification réussit, `400` si les données sont
invalides, `404` si le véhicule n'existe pas, `409` si une référence provoque
un doublon et `500` en cas d'erreur serveur.

#### Supprimer un véhicule

```http
DELETE /api/vehicules/:id
```

- `200` : suppression réussie ;
- `400` : identifiant invalide ;
- `404` : véhicule inexistant ;
- `409` : suppression refusée par une contrainte de clé étrangère ;
- `500` : erreur serveur.

Les images associées sont supprimées en base par Prisma. Les nouvelles images
sont supprimées dans Supabase Storage ; les anciennes références Cloudinary et
les anciennes images locales restent compatibles.

### 3. Véhicules à la une

```http
GET /api/accueil/vehicules
```

Cette route est destinée à la page d'accueil. Elle ne demande aucun corps ni
paramètre.

Elle retourne uniquement les véhicules dont `estMisEnAvant` vaut `true`.
Les véhicules sont triés de manière stable par identifiant croissant.

Pour chaque véhicule :

1. l'image principale est placée en premier ;
2. les autres images sont triées par `ordreAffichage` croissant ;
3. l'identifiant de l'image départage les égalités.

Réponse `200` :

```json
{
  "vehicules": [
    {
      "id": 4,
      "reference": "MA-001",
      "marque": "Renault",
      "modele": "Clio",
      "estMisEnAvant": true,
      "images": [
        {
          "id": 1,
          "url": "https://res.cloudinary.com/exemple/image/upload/...",
          "cloudinaryPublicId": "millesime-auto/vehicules/4/image",
          "estPrincipale": true,
          "ordreAffichage": 0
        }
      ]
    }
  ]
}
```

Si aucun véhicule n'est sélectionné, la réponse reste `200` :

```json
{ "vehicules": [] }
```

### 4. Images des véhicules

Préfixe : `/api/vehicules/:vehiculeId/images`

Les nouvelles images sont stockées sur Cloudinary. Les anciennes images dont
`url` commence par `/uploads/` restent servies localement.

#### Lister les images

```http
GET /api/vehicules/:vehiculeId/images
```

Réponse `200` :

```json
{
  "images": [
    {
      "id": 1,
      "url": "https://res.cloudinary.com/exemple/image/upload/...",
      "cloudinaryPublicId": "millesime-auto/vehicules/4/image",
      "texteAlternatif": "Vue avant",
      "estPrincipale": true,
      "ordreAffichage": 0
    }
  ]
}
```

Cette route trie les images par `ordreAffichage`, puis par `id`. Pour obtenir
l'ordre spécifique de la page d'accueil, utiliser `/api/accueil/vehicules`.

Réponses possibles : `400` identifiant invalide, `404` véhicule inexistant,
`200` tableau vide si le véhicule n'a pas d'image, ou `500` erreur serveur.

#### Ajouter une image

```http
POST /api/vehicules/:vehiculeId/images
Content-Type: multipart/form-data
```

Dans Postman, choisir `Body > form-data` :

| Clé | Type | Obligatoire | Description |
|---|---|---:|---|
| `image` | File | Oui | JPEG, JPG, PNG ou WEBP, 5 Mo maximum. |
| `texteAlternatif` | Text | Non | 255 caractères maximum. |
| `ordreAffichage` | Text | Non | Entier supérieur ou égal à 0, défaut `0`. |
| `estPrincipale` | Text | Non | `true` ou `false`. |

Le champ fichier doit obligatoirement s'appeler `image`. Le frontend ne doit
pas définir lui-même l'en-tête `Content-Type` avec une boundary.

Règles :

- le véhicule doit exister ;
- la première image devient automatiquement principale ;
- demander `estPrincipale: true` retire ce statut à l'ancienne image ;
- plusieurs images sont autorisées ;
- l'URL Cloudinary et le `cloudinaryPublicId` sont renvoyés dans la réponse.

Réponses :

- `201` : image créée ;
- `400` : fichier absent, format non accepté, fichier trop volumineux ou
  métadonnées invalides ;
- `404` : véhicule inexistant ;
- `503` : Cloudinary non configuré ou indisponible ;
- `500` : erreur PostgreSQL ou erreur interne.

#### Consulter une image

```http
GET /api/vehicules/:vehiculeId/images/:imageId
```

- `200` : `{ "image": { ... } }` ;
- `400` : identifiant invalide ;
- `404` : image inexistante ;
- `500` : erreur serveur.

Le contrôleur actuel recherche principalement avec `imageId`. Le frontend doit
donc toujours utiliser l'association correcte entre `vehiculeId` et `imageId`.

#### Modifier les métadonnées d'une image

```http
PUT /api/vehicules/:vehiculeId/images/:imageId
Content-Type: application/json
```

Le fichier lui-même ne peut pas être remplacé par cette route. Seuls les champs
suivants sont modifiables :

```json
{
  "texteAlternatif": "Nouvelle description",
  "ordreAffichage": 1,
  "estPrincipale": true
}
```

Au moins un champ doit être fourni.

Si `estPrincipale` passe à `true`, l'ancienne image principale est désactivée.
Si l'image principale est désactivée, une autre image est automatiquement
choisie. Si elle est la seule image, elle reste principale.

Réponses : `200` succès, `400` données invalides, `404` image inexistante et
`500` erreur serveur.

#### Supprimer une image

```http
DELETE /api/vehicules/:vehiculeId/images/:imageId
```

La suppression retire :

- l'enregistrement PostgreSQL ;
- le fichier local si l'image est une ancienne image `/uploads/...` ;
- la ressource Cloudinary si `cloudinaryPublicId` est renseigné.

Si l'image supprimée était principale, une autre image est sélectionnée selon
son ordre d'affichage. Si c'était la dernière image, le véhicule n'a plus
d'image.

Réponses :

- `200` : suppression réussie ;
- `400` : identifiant invalide ;
- `404` : image inexistante ;
- `503` : suppression Cloudinary impossible, l'enregistrement PostgreSQL est conservé ;
- `500` : erreur de base ou suppression locale impossible.

### 5. Contact

```http
POST /api/contact
Content-Type: application/json
```

Corps JSON :

| Champ | Obligatoire | Contraintes |
|---|---:|---|
| `nom` | Oui | Chaîne non vide, 100 caractères maximum. |
| `email` | Oui | Adresse e-mail valide, 254 caractères maximum. |
| `telephone` | Non | Chaîne, 30 caractères maximum. |
| `sujet` | Oui | Chaîne non vide, 150 caractères maximum. |
| `message` | Oui | Chaîne non vide, 5 000 caractères maximum. |
| `website` | Non | Champ honeypot, doit rester vide. |

Exemple :

```json
{
  "nom": "Jean Dupont",
  "email": "jean.dupont@example.com",
  "telephone": "0601020304",
  "sujet": "Demande d'information",
  "message": "Bonjour, je souhaite obtenir des informations."
}
```

Réponses :

- `200` : `{ "message": "Votre message a été envoyé avec succès." }` ;
- `400` : données invalides ou honeypot rempli ;
- `429` : plus de 5 requêtes par IP sur 15 minutes ;
- `503` : SMTP absent, mal configuré ou indisponible.

L'adresse du visiteur est placée dans `replyTo`. Elle n'est jamais utilisée
comme adresse expéditrice.

## Structure du projet

```text
src/
├── config/          # Prisma, PostgreSQL, Supabase Storage et Cloudinary legacy
├── controllers/     # logique des endpoints
├── middlewares/     # upload Multer et erreurs
├── constants/       # constantes métier
├── routes/          # routes Express
└── validators/      # validation des requêtes
uploads/
└── vehicules/       # conservation des anciennes images locales
```

## Tests et vérifications

```bash
npm test
```

La commande utilise le runner de tests natif Node.js. Des tests HTTP réels
doivent être effectués avec Postman ou un client équivalent lorsque PostgreSQL,
Cloudinary et SMTP sont configurés.

## Sécurité

- Ne jamais committer `.env` ;
- ne jamais exposer les clés Cloudinary ou SMTP ;
- ne pas utiliser `prisma db push` ou une réinitialisation destructive en production ;
- appliquer les migrations Prisma après vérification et sauvegarde ;
- aucune authentification administrateur n'est actuellement implémentée dans
  ce backend.
