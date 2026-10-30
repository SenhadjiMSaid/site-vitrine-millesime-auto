import ImageVehicule from "../models/vehicle-image.js";
import Vehicule from "../models/vehicle.js";

/**
 * Retourne la sélection manuelle des véhicules affichés sur l'accueil.
 *
 * Le tri des véhicules par id garantit une réponse stable. Les images sont
 * ensuite triées avec l'image principale en premier, puis par ordre demandé
 * et enfin par id pour départager les égalités.
 */
export async function listerVehiculesAccueil(_request, response) {
  try {
    const vehicules = await Vehicule.findAll({
      where: { estMisEnAvant: true },
      include: [{ model: ImageVehicule, as: "images", required: false }],
      order: [["id", "ASC"]],
    });

    const resultat = vehicules.map((vehicule) => {
      const donnees = vehicule.toJSON();
      donnees.images = (donnees.images ?? []).sort((premiere, seconde) => {
        if (premiere.estPrincipale !== seconde.estPrincipale) {
          return premiere.estPrincipale ? -1 : 1;
        }

        if (premiere.ordreAffichage !== seconde.ordreAffichage) {
          return premiere.ordreAffichage - seconde.ordreAffichage;
        }

        return premiere.id - seconde.id;
      });
      return donnees;
    });

    return response.status(200).json({ vehicules: resultat });
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
}
