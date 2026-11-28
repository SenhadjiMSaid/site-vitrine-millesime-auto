-- Ajoute le chemin Supabase Storage sans modifier les anciennes références
-- Cloudinary ni les anciennes URLs locales.
ALTER TABLE "ImageVehicules"
ADD COLUMN "storagePath" VARCHAR(500);
