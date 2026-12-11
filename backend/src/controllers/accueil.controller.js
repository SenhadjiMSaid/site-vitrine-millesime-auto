import prisma from "../config/prisma.js";

function trierImages(images) {
  return [...images].sort((premiere, seconde) => {
    if (premiere.estPrincipale !== seconde.estPrincipale) {
      return premiere.estPrincipale ? -1 : 1;
    }
    if (premiere.ordreAffichage !== seconde.ordreAffichage) {
      return premiere.ordreAffichage - seconde.ordreAffichage;
    }
    return premiere.id - seconde.id;
  });
}

function ajouterCategorie(vehicule, categorie, nomRelationImages) {
  const { [nomRelationImages]: images, ...donneesVehicule } = vehicule;
  return {
    ...donneesVehicule,
    categorie,
    images: trierImages(images),
  };
}

/** Retourne les véhicules mis en avant des deux tables avec leur catégorie. */
export async function listerVehiculesAccueil(_request, response) {
  try {
    const [neufs, occasions] = await Promise.all([
      prisma.vehiculeNeuf.findMany({
        where: { estMisEnAvant: true },
        include: { imagesNeuf: true },
      }),
      prisma.vehiculeOccasion.findMany({
        where: { estMisEnAvant: true },
        include: { imagesOccasion: true },
      }),
    ]);

    const vehicules = [
      ...neufs.map((vehicule) => ajouterCategorie(vehicule, "NEUF", "imagesNeuf")),
      ...occasions.map((vehicule) => ajouterCategorie(vehicule, "OCCASION", "imagesOccasion")),
    ].sort((premier, second) => {
      const dateComparison = premier.createdAt.getTime() - second.createdAt.getTime();
      if (dateComparison !== 0) return dateComparison;
      return premier.categorie.localeCompare(second.categorie);
    });

    return response.status(200).json({ vehicules });
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
}
