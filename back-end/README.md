# Millésime Auto — Backend

API REST du site Millésime Auto avec Node.js, Express, Prisma 6.19.3,
PostgreSQL Supabase et Supabase Storage.

Le backend utilise les modules ES (`import` / `export`). Le frontend Next.js
est indépendant et n'est pas modifié par ce projet.

## Prérequis

- Node.js compatible avec les modules ES utilisés par le projet ;
- npm ;
- un projet Supabase avec une base PostgreSQL accessible ;
- un bucket Storage public nommé `vehicules` ;
- un compte SMTP configuré pour utiliser `POST /api/contact`.

## Installation

```bash
npm install
cp .env.example .env
```

Créer `.env` à la racine de `back-end/` à partir de `.env.example`. Ne jamais
versionner `.env`.

Variables principales :

```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:3000
DATABASE_URL="postgresql://USER:PASSWORD@POOLER_HOST:5432/DATABASE"
DIRECT_URL="postgresql://USER:PASSWORD@DIRECT_HOST:5432/DATABASE"
SUPABASE_URL="https://PROJECT_REF.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="SERVER_ONLY_KEY"
SUPABASE_STORAGE_BUCKET=vehicules
```

Les variables SMTP sont nécessaires uniquement pour `POST /api/contact`. Les
variables Cloudinary restent disponibles pour les anciennes références, mais
les nouvelles images utilisent Supabase Storage.

Variables SMTP utilisées : `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT_EMAIL` et
`CONTACT_FROM_EMAIL`.

Variables Cloudinary conservées pour les anciennes images :
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` et `CLOUDINARY_API_SECRET`.

## Démarrage

```bash
npm run dev
```

Ou en mode normal :

```bash
npm start
```

Le serveur se connecte à PostgreSQL avant d'accepter les requêtes. Le schéma
est géré exclusivement avec Prisma Migrations ; aucune synchronisation
automatique n'est exécutée au démarrage.

## Base de données

Les véhicules sont séparés en deux tables :

- `VehiculesNeufs`
- `VehiculesOccasion`

Les images sont regroupées dans une table commune `ImagesVehicules`. Chaque
ligne référence exactement un véhicule neuf ou un véhicule d'occasion grâce à
deux clés étrangères nullable et une contrainte PostgreSQL `CHECK`.

Les références sont uniques dans chaque table et globalement uniques entre les
deux catégories grâce aux contraintes PostgreSQL et aux triggers de la
migration de séparation.

Les images sont supprimées en base avec leur véhicule grâce à `ON DELETE
CASCADE`. Les fichiers Supabase Storage sont supprimés par le backend avant la
suppression du véhicule ou de l'image.

Commandes Prisma :

```bash
npx prisma validate
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
```

## Route de santé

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

## API des véhicules neufs

Préfixe : `/api/vehicules/neufs`

| Méthode | Endpoint | Fonction |
|---|---|---|
| GET | `/api/vehicules/neufs` | Liste filtrée et paginée |
| GET | `/api/vehicules/neufs/:id` | Détail avec images |
| POST | `/api/vehicules/neufs` | Création avec 0 à 10 images facultatives |
| PUT | `/api/vehicules/neufs/:id` | Modification partielle |
| DELETE | `/api/vehicules/neufs/:id` | Suppression et nettoyage des images |

## API des véhicules d'occasion

Préfixe : `/api/vehicules/occasions`

| Méthode | Endpoint | Fonction |
|---|---|---|
| GET | `/api/vehicules/occasions` | Liste filtrée et paginée |
| GET | `/api/vehicules/occasions/:id` | Détail avec images |
| POST | `/api/vehicules/occasions` | Création avec 0 à 10 images facultatives |
| PUT | `/api/vehicules/occasions/:id` | Modification partielle |
| DELETE | `/api/vehicules/occasions/:id` | Suppression et nettoyage des images |

Les anciennes routes génériques `/api/vehicules` et
`/api/vehicules/:id/images` n'existent plus.

### Champs de création

Les champs obligatoires sont :

- `reference` : chaîne de 32 caractères maximum, unique globalement ;
- `marque` : chaîne de 100 caractères maximum ;
- `modele` : chaîne de 120 caractères maximum ;
- `anneeFabrication` : entier supérieur ou égal à 1900 ;
- `typeCarburant` : `ESSENCE`, `DIESEL`, `HYBRIDE`, `ELECTRIQUE`, `GPL` ou `AUTRE` ;
- `typeBoiteVitesse` : `MANUELLE` ou `AUTOMATIQUE` ;
- `prixHt` : nombre positif ou nul.

Les champs facultatifs sont `kilometrageKm`, `puissanceCh`, `couleur`,
`nombrePortes`, `nombrePlaces`, `statutCommercial`,
`statutApprovisionnement`, `estMisEnAvant` et `description`.

### Création JSON sans image

```http
POST /api/vehicules/neufs
Content-Type: application/json
```

```json
{
  "reference": "MA-NEUF-001",
  "marque": "Renault",
  "modele": "Megane E-Tech",
  "anneeFabrication": 2025,
  "typeCarburant": "ELECTRIQUE",
  "typeBoiteVitesse": "AUTOMATIQUE",
  "prixHt": 32000,
  "estMisEnAvant": true
}
```

Remplacer `neufs` par `occasions` pour créer un véhicule d'occasion.

### Création multipart avec plusieurs images

```http
POST /api/vehicules/occasions
Content-Type: multipart/form-data
```

Dans Postman, utiliser `Body > form-data`. Le champ `images` est facultatif et
peut être répété de 1 à 10 fois. Chaque fichier doit être au format JPEG, JPG,
PNG ou WEBP et ne doit pas dépasser 5 Mo. Les valeurs numériques et booléennes
envoyées comme texte sont converties et validées côté backend.

Exemple de champs :

```text
reference=MA-OCC-001
marque=Peugeot
modele=208
anneeFabrication=2022
typeCarburant=ESSENCE
typeBoiteVitesse=MANUELLE
kilometrageKm=35000
prixHt=15000
images=<photo-1>
images=<photo-2>
images=<photo-3>
```

Chaque fichier est enregistré dans l'ordre d'envoi. La première image est
principale (`estPrincipale: true`, `ordreAffichage: 0`) et les suivantes ne le
sont pas. Pour les anciennes intégrations, le champ unique `image` reste
accepté ; il est toutefois recommandé d'utiliser `images` pour toute nouvelle
requête.

Une requête contenant plus de 10 images est rejetée avec HTTP `400`. Les
formats non autorisés et les fichiers dépassant 5 Mo sont également rejetés
avec HTTP `400`. En cas d'échec après le début de l'upload, les fichiers déjà
envoyés et le véhicule créé sont nettoyés autant que possible.

L'image est enregistrée dans Supabase Storage sous :

```text
neufs/<id>/<uuid>.<extension>
occasions/<id>/<uuid>.<extension>
```

La première image devient automatiquement principale avec `ordreAffichage: 0`.

### Filtres, pagination et tri

Les routes de liste acceptent :

| Paramètre | Fonction |
|---|---|
| `reference` | recherche partielle |
| `marque` | recherche partielle |
| `modele` | recherche partielle |
| `typeCarburant` | filtre exact |
| `typeBoiteVitesse` | filtre exact |
| `statutCommercial` | `DISPONIBLE`, `RESERVE`, `VENDU` |
| `statutApprovisionnement` | `EN_STOCK`, `SUR_COMMANDE` |
| `prixMin`, `prixMax` | bornes sur `prixHt` |
| `anneeMin`, `anneeMax` | bornes sur `anneeFabrication` |
| `kilometrageMin`, `kilometrageMax` | bornes sur `kilometrageKm` |
| `page` | défaut `1` |
| `limit` | de `1` à `100`, défaut `10` |
| `tri` | `prix`, `annee`, `kilometrage`, `dateCreation` |
| `ordre` | `ASC` ou `DESC`, défaut `DESC` |

Exemple :

```http
GET /api/vehicules/occasions?marque=Peugeot&typeCarburant=ESSENCE&prixMax=20000&page=1&limit=10
```

Les filtres sont combinés avec `AND`. Une recherche sans résultat renvoie
`200` avec `vehicules: []`.

## API des images

Les routes sont séparées par catégorie :

```text
/api/vehicules/neufs/:vehiculeId/images
/api/vehicules/occasions/:vehiculeId/images
```

Méthodes disponibles pour chaque catégorie :

| Méthode | Suffixe | Fonction |
|---|---|---|
| GET | `/images` | liste des images |
| POST | `/images` | ajout multipart |
| GET | `/images/:imageId` | détail d'une image |
| PUT | `/images/:imageId` | modification des métadonnées |
| DELETE | `/images/:imageId` | suppression Storage et PostgreSQL |

Le POST utilise `multipart/form-data` avec le champ fichier `image`. Les
champs facultatifs sont `texteAlternatif`, `ordreAffichage` et
`estPrincipale`.

Une seule image principale est conservée par véhicule. Lorsqu'une image
principale est supprimée, une autre image est automatiquement promue.

## Véhicules à la une

```http
GET /api/accueil/vehicules
```

La route rassemble les véhicules neufs et d'occasion dont
`estMisEnAvant=true`. Chaque objet contient `categorie`, avec la valeur
`NEUF` ou `OCCASION`, ainsi que ses images triées : image principale en
premier, puis `ordreAffichage` et `id`.

Si aucun véhicule n'est sélectionné :

```json
{ "vehicules": [] }
```

## Contact

```http
POST /api/contact
Content-Type: application/json
```

Champs obligatoires : `nom`, `email`, `sujet`, `message`.
Champ facultatif : `telephone`. Le champ honeypot `website` doit rester vide.

La route est limitée à 5 requêtes par IP sur 15 minutes et utilise Nodemailer
avec les variables SMTP du fichier `.env`.

## Tests

```bash
npm test
npx prisma validate
npx prisma migrate status
```

Les tests fonctionnels nécessitent un serveur PostgreSQL/Supabase accessible,
un bucket Storage `vehicules` et les variables d'environnement correspondantes.
