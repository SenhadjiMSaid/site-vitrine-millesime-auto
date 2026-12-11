-- Refonte destructive validée : séparation des véhicules neufs et d'occasion.
-- Les anciennes tables Vehicules et ImageVehicules sont supprimées sans transfert.

DROP TABLE IF EXISTS "ImageVehicules";
DROP TABLE IF EXISTS "Vehicules";
DROP TYPE IF EXISTS "TypeVehicule";

CREATE TABLE "VehiculesNeufs" (
    "id" SERIAL NOT NULL,
    "reference" VARCHAR(32) NOT NULL,
    "marque" VARCHAR(100) NOT NULL,
    "modele" VARCHAR(120) NOT NULL,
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

    CONSTRAINT "VehiculesNeufs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VehiculesOccasion" (
    "id" SERIAL NOT NULL,
    "reference" VARCHAR(32) NOT NULL,
    "marque" VARCHAR(100) NOT NULL,
    "modele" VARCHAR(120) NOT NULL,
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

    CONSTRAINT "VehiculesOccasion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImagesVehiculesNeufs" (
    "id" SERIAL NOT NULL,
    "vehiculeNeufId" INTEGER NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "cloudinaryPublicId" VARCHAR(255),
    "storagePath" VARCHAR(500),
    "texteAlternatif" VARCHAR(255),
    "estPrincipale" BOOLEAN NOT NULL DEFAULT false,
    "ordreAffichage" SMALLINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImagesVehiculesNeufs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImagesVehiculesOccasion" (
    "id" SERIAL NOT NULL,
    "vehiculeOccasionId" INTEGER NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "cloudinaryPublicId" VARCHAR(255),
    "storagePath" VARCHAR(500),
    "texteAlternatif" VARCHAR(255),
    "estPrincipale" BOOLEAN NOT NULL DEFAULT false,
    "ordreAffichage" SMALLINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImagesVehiculesOccasion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VehiculesNeufs_reference_key" ON "VehiculesNeufs"("reference");
CREATE UNIQUE INDEX "VehiculesOccasion_reference_key" ON "VehiculesOccasion"("reference");
CREATE INDEX "ImagesVehiculesNeufs_vehiculeNeufId_idx" ON "ImagesVehiculesNeufs"("vehiculeNeufId");
CREATE INDEX "ImagesVehiculesOccasion_vehiculeOccasionId_idx" ON "ImagesVehiculesOccasion"("vehiculeOccasionId");

ALTER TABLE "ImagesVehiculesNeufs"
    ADD CONSTRAINT "ImagesVehiculesNeufs_vehiculeNeufId_fkey"
    FOREIGN KEY ("vehiculeNeufId") REFERENCES "VehiculesNeufs"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ImagesVehiculesOccasion"
    ADD CONSTRAINT "ImagesVehiculesOccasion_vehiculeOccasionId_fkey"
    FOREIGN KEY ("vehiculeOccasionId") REFERENCES "VehiculesOccasion"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Une simple contrainte UNIQUE par table ne garantit pas l'unicité globale.
-- Ces triggers utilisent un verrou transactionnel par référence pour éviter
-- les doublons entre VehiculesNeufs et VehiculesOccasion, y compris en cas
-- de créations concurrentes.
CREATE OR REPLACE FUNCTION verifier_reference_vehicule_globale()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW."reference", 0));

    IF TG_TABLE_NAME = 'VehiculesNeufs' THEN
        IF EXISTS (
            SELECT 1 FROM "VehiculesOccasion"
            WHERE "reference" = NEW."reference"
        ) THEN
            RAISE EXCEPTION 'La référence du véhicule existe déjà.'
                USING ERRCODE = '23505', CONSTRAINT = 'vehicules_reference_globale_key';
        END IF;
    ELSE
        IF EXISTS (
            SELECT 1 FROM "VehiculesNeufs"
            WHERE "reference" = NEW."reference"
        ) THEN
            RAISE EXCEPTION 'La référence du véhicule existe déjà.'
                USING ERRCODE = '23505', CONSTRAINT = 'vehicules_reference_globale_key';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "VehiculesNeufs_reference_globale_trigger"
BEFORE INSERT OR UPDATE OF "reference" ON "VehiculesNeufs"
FOR EACH ROW EXECUTE FUNCTION verifier_reference_vehicule_globale();

CREATE TRIGGER "VehiculesOccasion_reference_globale_trigger"
BEFORE INSERT OR UPDATE OF "reference" ON "VehiculesOccasion"
FOR EACH ROW EXECUTE FUNCTION verifier_reference_vehicule_globale();
