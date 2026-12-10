import prisma from "../config/prisma.js";

const QUATRE_JOURS_MS = 4 * 24 * 60 * 60 * 1000;
const FREQUENCE_QUOTIDIENNE_MS = 24 * 60 * 60 * 1000;
const VERROU_NETTOYAGE_AVIS = 742031;
let nettoyageDemarre = false;

export async function nettoyerAvisRefusesExpires() {
  const dateLimite = new Date(Date.now() - QUATRE_JOURS_MS);

  try {
    const resultat = await prisma.$transaction(async (transaction) => {
      // Le verrou advisory est propre à PostgreSQL et est libéré à la fin
      // de la transaction. Il évite un nettoyage concurrent entre instances.
      const [verrou] = await transaction.$queryRaw`
        SELECT pg_try_advisory_xact_lock(${VERROU_NETTOYAGE_AVIS}) AS locked
      `;

      if (!verrou?.locked) {
        return { count: 0 };
      }

      return transaction.avisClient.deleteMany({
        where: {
          statut: "REFUSE",
          refuseAt: { lte: dateLimite },
        },
      });
    });

    if (resultat.count > 0) {
      console.log(`[avis] ${resultat.count} avis refusé(s) arrivé(s) à expiration ont été supprimé(s).`);
    }
  } catch (error) {
    // La tâche ne doit jamais arrêter le serveur et ne journalise aucune donnée personnelle.
    console.error("[avis] Échec du nettoyage automatique des avis refusés.", error.message);
  }
}

export function demarrerNettoyageAvis() {
  if (nettoyageDemarre) {
    return;
  }

  nettoyageDemarre = true;
  void nettoyerAvisRefusesExpires();
  setInterval(() => {
    void nettoyerAvisRefusesExpires();
  }, FREQUENCE_QUOTIDIENNE_MS);
}
