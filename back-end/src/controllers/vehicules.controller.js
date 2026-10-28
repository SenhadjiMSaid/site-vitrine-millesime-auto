import {
  ForeignKeyConstraintError,
  Op,
  UniqueConstraintError,
  ValidationError,
} from "sequelize";
import ImageVehicule from "../models/vehicle-image.js";
import Vehicule from "../models/vehicle.js";

function lireIdentifiant(request) {
  const id = Number.parseInt(request.params.id, 10);
  if (!Number.isSafeInteger(id) || id < 1 || String(id) !== request.params.id) {
    const error = new Error("L'identifiant du véhicule est invalide.");
    error.status = 400;
    throw error;
  }
  return id;
}

function inclureImages(avecImages = false) {
  return avecImages ? [{ model: ImageVehicule, as: "images" }] : [];
}

function construireFiltres(query) {
  const where = {};
  const parseNumber = (nom) => (query[nom] === undefined ? undefined : Number(query[nom]));

  if (query.reference) where.reference = { [Op.like]: `%${query.reference.trim()}%` };
  if (query.typeVehicule) where.typeVehicule = query.typeVehicule;
  if (query.typeCarburant) where.typeCarburant = query.typeCarburant;
  if (query.typeBoiteVitesse) where.typeBoiteVitesse = query.typeBoiteVitesse;
  if (query.statutCommercial) where.statutCommercial = query.statutCommercial;
  if (query.statutApprovisionnement) where.statutApprovisionnement = query.statutApprovisionnement;
  if (query.marque) where.marque = { [Op.like]: `%${query.marque.trim()}%` };
  if (query.modele) where.modele = { [Op.like]: `%${query.modele.trim()}%` };

  const filtresNumeriques = [
    ["prixMin", "prixHt", Op.gte], ["prixMax", "prixHt", Op.lte],
    ["anneeMin", "anneeFabrication", Op.gte], ["anneeMax", "anneeFabrication", Op.lte],
    ["kilometrageMin", "kilometrageKm", Op.gte], ["kilometrageMax", "kilometrageKm", Op.lte],
  ];
  for (const [parametre, champ, operateur] of filtresNumeriques) {
    if (query[parametre] !== undefined) {
      const valeur = parseNumber(parametre);
      where[champ] = { ...(where[champ] ?? {}), [operateur]: valeur };
    }
  }

  return { where };
}

function lireTri(query) {
  const champs = {
    prix: "prixHt",
    annee: "anneeFabrication",
    kilometrage: "kilometrageKm",
    dateCreation: "createdAt",
  };
  const champ = champs[query.tri] ?? "createdAt";
  const ordre = String(query.ordre ?? "DESC").toUpperCase() === "ASC" ? "ASC" : "DESC";
  return [[champ, ordre]];
}

/**
 * Liste les véhicules avec les filtres transmis dans l'URL.
 *
 * Route complète : GET /api/vehicules
 * Le middleware validerFiltresVehicules, exécuté avant ce contrôleur, valide
 * les paramètres et ajoute request.pagination. Les filtres sont ensuite
 * convertis en conditions Sequelize dans construireFiltres(request.query).
 *
 * FILTRES TEXTUELS (recherche partielle)
 * - reference : texte. Recherche la valeur n'importe où dans la référence.
 *   Exemple : GET /api/vehicules?reference=MA-20
 * - marque : texte. Recherche partiellement dans le champ marque.
 *   Exemple : GET /api/vehicules?marque=Renault
 * - modele : texte. Recherche partiellement dans le champ modele.
 *   Exemple : GET /api/vehicules?modele=Clio
 * Les espaces au début et à la fin sont retirés. La comparaison utilise
 * SQL LIKE ; la sensibilité à la casse dépend donc de la collation MySQL.
 *
 * FILTRES À VALEUR EXACTE
 * - typeVehicule : NEUF, OCCASION, -5ANS ou -3ANS.
 *   Exemple : GET /api/vehicules?typeVehicule=OCCASION
 * - typeCarburant : ESSENCE, DIESEL, HYBRIDE, ELECTRIQUE, GPL ou AUTRE.
 *   Exemple : GET /api/vehicules?typeCarburant=DIESEL
 * - typeBoiteVitesse : MANUELLE ou AUTOMATIQUE.
 *   Exemple : GET /api/vehicules?typeBoiteVitesse=AUTOMATIQUE
 * - statutCommercial : DISPONIBLE, RESERVE ou VENDU.
 *   Exemple : GET /api/vehicules?statutCommercial=DISPONIBLE
 * - statutApprovisionnement : EN_STOCK ou SUR_COMMANDE.
 *   Exemple : GET /api/vehicules?statutApprovisionnement=EN_STOCK
 * Ces valeurs sont contrôlées par validerFiltresVehicules. Une valeur
 * inconnue entraîne une réponse HTTP 400 avant l'exécution de la requête.
 *
 * FILTRES NUMÉRIQUES (bornes inclusives)
 * - prixMin et prixMax : bornes du prixHt, nombres positifs ou nuls.
 *   Exemple : GET /api/vehicules?prixMin=10000&prixMax=20000
 * - anneeMin et anneeMax : bornes de anneeFabrication, entiers >= 1900.
 *   Exemple : GET /api/vehicules?anneeMin=2020&anneeMax=2025
 * - kilometrageMin et kilometrageMax : bornes de kilometrageKm, entiers >= 0.
 *   Exemple : GET /api/vehicules?kilometrageMin=10000&kilometrageMax=50000
 * Un nombre invalide ou négatif entraîne une réponse HTTP 400.
 *
 * COMBINAISON DES FILTRES
 * Les conditions présentes dans where sont combinées par Sequelize avec AND.
 * Par exemple, marque=Renault&typeCarburant=DIESEL&prixMax=20000 retourne
 * uniquement les véhicules qui satisfont simultanément ces trois conditions.
 * Un paramètre absent n'ajoute aucune condition. Sans filtre, tous les
 * véhicules sont retournés, avec pagination. Une recherche sans résultat
 * répond HTTP 200 avec vehicules: [] et une pagination dont total vaut 0.
 *
 * PAGINATION
 * - page : numéro de page entier positif ; valeur par défaut : 1.
 * - limit : nombre de résultats par page, entre 1 et 100 ; valeur par défaut : 10.
 *   Exemple : GET /api/vehicules?page=2&limit=10
 * Ces valeurs sont placées dans request.pagination par le validateur.
 *
 * TRI
 * - tri : prix, annee, kilometrage ou dateCreation.
 * - ordre : ASC ou DESC ; valeur par défaut : DESC.
 *   Le tri par défaut est donc createdAt DESC (du plus récent au plus ancien).
 *   Exemple : GET /api/vehicules?tri=prix&ordre=ASC
 * Le paramètre sortBy n'est pas pris en charge et est ignoré. Un tri inconnu
 * est rejeté par le validateur ; l'ordre absent utilise DESC, tandis que
 * l'ordre DESC est accepté explicitement.
 *
 * EXEMPLES COMBINÉS
 * - GET /api/vehicules?marque=Renault&modele=Clio
 * - GET /api/vehicules?marque=Renault&typeCarburant=DIESEL
 * - GET /api/vehicules?prixMin=10000&prixMax=20000
 * - GET /api/vehicules?anneeMin=2020&anneeMax=2025
 * - GET /api/vehicules?kilometrageMin=10000&kilometrageMax=50000
 * - GET /api/vehicules?marque=Renault&typeCarburant=DIESEL&prixMax=20000&page=1&limit=10
 */
export async function listerVehicules(request, response) {
  try {
    const { page, limit } = request.pagination;
    const offset = (page - 1) * limit;
    const { where } = construireFiltres(request.query);

    const resultat = await Vehicule.findAndCountAll({
      where,
      order: lireTri(request.query),
      limit,
      offset,
      distinct: true,
    });

    return response.status(200).json({
      vehicules: resultat.rows,
      pagination: {
        page,
        limit,
        total: resultat.count,
        totalPages: Math.ceil(resultat.count / limit),
      },
    });
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
}

export async function obtenirVehicule(request, response) {
  try {
    const vehicule = await Vehicule.findByPk(lireIdentifiant(request), {
      include: inclureImages(true),
    });
    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });
    return response.status(200).json({ vehicule });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function creerVehicule(request, response) {
  try {
    const vehicule = await Vehicule.create(request.body);
    await vehicule.reload({ include: inclureImages(true) });
    return response.status(201).json({ message: "Véhicule créé avec succès.", vehicule });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return response.status(409).json({ message: "Cette référence de véhicule existe déjà." });
    }
    if (error instanceof ForeignKeyConstraintError) {
      return response.status(400).json({ message: "Le modèle de véhicule indiqué est introuvable." });
    }
    if (error instanceof ValidationError) {
      return response.status(400).json({ message: "Les données du véhicule sont invalides." });
    }
    if (error.status) {
      return response.status(error.status).json({ message: error.message });
    }
    return response.status(500).json({ error: error.message });
  }
}

export async function modifierVehicule(request, response) {
  try {
    const vehicule = await Vehicule.findByPk(lireIdentifiant(request));
    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

    const donneesVehicule = { ...request.body };

    Object.assign(vehicule, donneesVehicule);
    await vehicule.save();
    await vehicule.reload({ include: inclureImages(true) });
    return response.status(200).json({ message: "Véhicule modifié avec succès.", vehicule });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return response.status(409).json({ message: "Cette référence de véhicule existe déjà." });
    }
    if (error instanceof ValidationError) {
      return response.status(400).json({ message: "Les données du véhicule sont invalides." });
    }
    if (error.status) {
      return response.status(error.status).json({ message: error.message });
    }
    return response.status(500).json({ error: error.message });
  }
}

export async function supprimerVehicule(request, response) {
  try {
    const vehicule = await Vehicule.findByPk(lireIdentifiant(request));
    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

    await vehicule.destroy();
    return response.status(200).json({ message: "Véhicule supprimé avec succès." });
  } catch (error) {
    if (error instanceof ForeignKeyConstraintError
      || error.name === "SequelizeForeignKeyConstraintError") {
      return response.status(409).json({
        message: "Ce véhicule ne peut pas être supprimé car il est utilisé par une autre ressource.",
      });
    }
    return response.status(500).json({ error: error.message });
  }
}
