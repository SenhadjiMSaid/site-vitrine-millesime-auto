-- Les deux tables d'images créées par la migration précédente sont vides.
-- Elles sont remplacées par une table commune, sans toucher aux tables de véhicules.
DROP TABLE IF EXISTS "ImagesVehiculesNeufs";
DROP TABLE IF EXISTS "ImagesVehiculesOccasion";

CREATE TABLE "ImagesVehicules" (
    "id" SERIAL NOT NULL,
    "vehiculeNeufId" INTEGER,
    "vehiculeOccasionId" INTEGER,
    "url" VARCHAR(500) NOT NULL,
    "cloudinaryPublicId" VARCHAR(255),
    "storagePath" VARCHAR(500),
    "texteAlternatif" VARCHAR(255),
    "estPrincipale" BOOLEAN NOT NULL DEFAULT false,
    "ordreAffichage" SMALLINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ImagesVehicules_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ImagesVehicules_un_seul_vehicule_check" CHECK (
        ("vehiculeNeufId" IS NOT NULL AND "vehiculeOccasionId" IS NULL)
        OR ("vehiculeNeufId" IS NULL AND "vehiculeOccasionId" IS NOT NULL)
    )
);

CREATE INDEX "ImagesVehicules_vehiculeNeufId_idx"
    ON "ImagesVehicules" ("vehiculeNeufId");
CREATE INDEX "ImagesVehicules_vehiculeOccasionId_idx"
    ON "ImagesVehicules" ("vehiculeOccasionId");

ALTER TABLE "ImagesVehicules"
    ADD CONSTRAINT "ImagesVehicules_vehiculeNeufId_fkey"
    FOREIGN KEY ("vehiculeNeufId") REFERENCES "VehiculesNeufs"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ImagesVehicules"
    ADD CONSTRAINT "ImagesVehicules_vehiculeOccasionId_fkey"
    FOREIGN KEY ("vehiculeOccasionId") REFERENCES "VehiculesOccasion"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "ImagesVehicules_neuf_principale_key"
    ON "ImagesVehicules" ("vehiculeNeufId")
    WHERE "vehiculeNeufId" IS NOT NULL AND "estPrincipale" = true;

CREATE UNIQUE INDEX "ImagesVehicules_occasion_principale_key"
    ON "ImagesVehicules" ("vehiculeOccasionId")
    WHERE "vehiculeOccasionId" IS NOT NULL AND "estPrincipale" = true;
