-- Migration initiale Millesime Auto.
-- Générée depuis prisma/schema.prisma avec prisma migrate diff.
-- Cette migration n'a pas été exécutée sur Supabase.

CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "TypeVehicule" AS ENUM ('NEUF', 'OCCASION', '-5ANS', '-3ANS');
CREATE TYPE "TypeCarburant" AS ENUM ('ESSENCE', 'DIESEL', 'HYBRIDE', 'ELECTRIQUE', 'GPL', 'AUTRE');
CREATE TYPE "TypeBoiteVitesse" AS ENUM ('MANUELLE', 'AUTOMATIQUE');
CREATE TYPE "StatutCommercial" AS ENUM ('DISPONIBLE', 'RESERVE', 'VENDU');
CREATE TYPE "StatutApprovisionnement" AS ENUM ('EN_STOCK', 'SUR_COMMANDE');

CREATE TABLE "Vehicules" (
    "id" SERIAL NOT NULL,
    "reference" VARCHAR(32) NOT NULL,
    "marque" VARCHAR(100) NOT NULL,
    "modele" VARCHAR(120) NOT NULL,
    "typeVehicule" "TypeVehicule" NOT NULL,
    "anneeFabrication" SMALLINT NOT NULL,
    "typeCarburant" "TypeCarburant" NOT NULL,
    "typeBoiteVitesse" "TypeBoiteVitesse" NOT NULL,
    "kilometrageKm" INTEGER NOT NULL DEFAULT 0,
    "puissanceCh" SMALLINT,
    "couleur" VARCHAR(50),
    "nombrePortes" SMALLINT,
    "nombrePlaces" SMALLINT,
    "prixHt" DECIMAL(12,2) NOT NULL,
    "statutCommercial" "StatutCommercial" DEFAULT 'DISPONIBLE',
    "statutApprovisionnement" "StatutApprovisionnement" DEFAULT 'EN_STOCK',
    "estMisEnAvant" BOOLEAN DEFAULT false,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImageVehicules" (
    "id" SERIAL NOT NULL,
    "vehiculeId" INTEGER NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "cloudinaryPublicId" VARCHAR(255),
    "texteAlternatif" VARCHAR(255),
    "estPrincipale" BOOLEAN NOT NULL DEFAULT false,
    "ordreAffichage" SMALLINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImageVehicules_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Vehicules_reference_key" ON "Vehicules"("reference");
CREATE INDEX "ImageVehicules_vehiculeId_idx" ON "ImageVehicules"("vehiculeId");

ALTER TABLE "ImageVehicules"
    ADD CONSTRAINT "ImageVehicules_vehiculeId_fkey"
    FOREIGN KEY ("vehiculeId") REFERENCES "Vehicules"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
