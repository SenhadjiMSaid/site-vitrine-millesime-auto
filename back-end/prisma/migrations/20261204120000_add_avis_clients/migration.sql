CREATE TYPE "TypeAvis" AS ENUM ('TEXTE', 'NOTE');

CREATE TYPE "StatutAvis" AS ENUM ('EN_ATTENTE', 'APPROUVE', 'REFUSE');

CREATE TABLE "AvisClients" (
    "id" SERIAL NOT NULL,
    "nom" VARCHAR(100) NOT NULL,
    "prenom" VARCHAR(100) NOT NULL,
    "telephone" VARCHAR(30) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "typeAvis" "TypeAvis" NOT NULL,
    "commentaire" TEXT,
    "note" DECIMAL(2,1),
    "statut" "StatutAvis" NOT NULL DEFAULT 'EN_ATTENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AvisClients_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AvisClients_note_valid_check" CHECK (
        "note" IS NULL
        OR (
            "note" >= 1
            AND "note" <= 5
            AND "note" * 2 = TRUNC("note" * 2)
        )
    ),
    CONSTRAINT "AvisClients_type_coherent_check" CHECK (
        (
            "typeAvis" = 'TEXTE'
            AND "commentaire" IS NOT NULL
            AND BTRIM("commentaire") <> ''
            AND "note" IS NULL
        )
        OR (
            "typeAvis" = 'NOTE'
            AND "note" IS NOT NULL
            AND "commentaire" IS NULL
        )
    )
);

CREATE INDEX "AvisClients_statut_idx" ON "AvisClients"("statut");
CREATE INDEX "AvisClients_createdAt_idx" ON "AvisClients"("createdAt");
