import prisma from "../config/prisma.js";

/** Retourne les véhicules mis en avant avec leurs images triées. */
export async function listerVehiculesAccueil(_request, response) {
  try {
    const vehicules = await prisma.vehicule.findMany({
      where: { estMisEnAvant: true },
      include: { images: true },
      orderBy: { id: "asc" },
    });

    const resultat = vehicules.map((vehicule) => ({
      ...vehicule,
      images: [...vehicule.images].sort((premiere, seconde) => {
        if (premiere.estPrincipale !== seconde.estPrincipale) {
          return premiere.estPrincipale ? -1 : 1;
        }
        if (premiere.ordreAffichage !== seconde.ordreAffichage) {
          return premiere.ordreAffichage - seconde.ordreAffichage;
        }
        return premiere.id - seconde.id;
      }),
    }));

    return response.status(200).json({ vehicules: resultat });
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
}
