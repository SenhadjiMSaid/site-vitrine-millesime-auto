import { Router } from "express";
import {
  creerVehicule,
  listerVehicules,
  modifierVehicule,
  obtenirVehicule,
  supprimerVehicule,
} from "../controllers/vehicules.controller.js";
import {
  validerCreationVehicule,
  validerFiltresVehicules,
  validerModificationVehicule,
} from "../validators/vehicule.validator.js";


//      /api/vehicules

const router = Router();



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


router.get("/", 
  validerFiltresVehicules, 
  listerVehicules);


router.get("/:id", 
  obtenirVehicule);

// reqBody: {reference*, marque*, modele*,
// typeVehicule*, anneeFabrication*, typeCarburant*, 
// typeBoiteVitesse*, kilometrageKm*, puissanceCh, couleur, 
// nombrePortes, nombrePlaces, prixHt*, prixTtc, statutCommercial*, 
// statutApprovisionnement*, description}

router.post("/", 
  validerCreationVehicule, 
  creerVehicule);


router.put("/:id", 
  validerModificationVehicule, 
  modifierVehicule);


router.delete("/:id", 
  supprimerVehicule);

export default router;
