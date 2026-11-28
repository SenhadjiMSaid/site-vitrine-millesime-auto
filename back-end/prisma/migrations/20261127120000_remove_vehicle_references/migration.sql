-- La référence n'est plus utilisée dans le catalogue.
DROP TRIGGER IF EXISTS "VehiculesNeufs_reference_globale_trigger" ON "VehiculesNeufs";
DROP TRIGGER IF EXISTS "VehiculesOccasion_reference_globale_trigger" ON "VehiculesOccasion";
DROP FUNCTION IF EXISTS verifier_reference_vehicule_globale();

DROP INDEX IF EXISTS "VehiculesNeufs_reference_key";
DROP INDEX IF EXISTS "VehiculesOccasion_reference_key";

ALTER TABLE "VehiculesNeufs" DROP COLUMN IF EXISTS "reference";
ALTER TABLE "VehiculesOccasion" DROP COLUMN IF EXISTS "reference";
