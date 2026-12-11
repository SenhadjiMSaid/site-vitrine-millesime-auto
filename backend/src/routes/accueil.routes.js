import { Router } from "express";
import { listerVehiculesAccueil } from "../controllers/accueil.controller.js";

const router = Router();

/*
 * GET /api/accueil/vehicules
 *
 * Retourne les véhicules sélectionnés manuellement avec estMisEnAvant=true.
 * Cette route est publique et destinée à la section « Véhicules à la une ».
 * Elle n'attend aucun corps ni paramètre de requête.
 *
 * Réponse HTTP 200 : { vehicules: [...] }. Si aucune sélection n'existe,
 * la réponse est { vehicules: [] }.
 * Les véhicules sont triés par id croissant. Pour chaque véhicule, l'image
 * principale est placée en premier, puis les autres par ordreAffichage croissant
 * et id croissant.
 *
 * Exemple : GET /api/accueil/vehicules
 */
router.get("/vehicules", listerVehiculesAccueil);

export default router;
