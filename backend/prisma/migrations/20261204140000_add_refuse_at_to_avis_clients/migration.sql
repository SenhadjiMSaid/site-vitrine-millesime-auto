-- Ajoute la date de refus utilisée par le nettoyage automatique des avis expirés.
ALTER TABLE "AvisClients"
ADD COLUMN "refuseAt" TIMESTAMP(3);
