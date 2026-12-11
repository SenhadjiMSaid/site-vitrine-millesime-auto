-- Simplifie les avis : lieu obligatoire, e-mail facultatif et contenu libre
-- sous réserve de fournir au moins un commentaire ou une note.
ALTER TABLE "AvisClients"
ADD COLUMN "lieu" VARCHAR(150) NOT NULL;

ALTER TABLE "AvisClients"
ALTER COLUMN "email" DROP NOT NULL;

ALTER TABLE "AvisClients"
DROP CONSTRAINT "AvisClients_type_coherent_check";

ALTER TABLE "AvisClients"
DROP COLUMN "typeAvis";

DROP TYPE "TypeAvis";

ALTER TABLE "AvisClients"
ADD CONSTRAINT "AvisClients_content_check" CHECK (
    (
        "commentaire" IS NOT NULL
        AND BTRIM("commentaire") <> ''
    )
    OR "note" IS NOT NULL
);
