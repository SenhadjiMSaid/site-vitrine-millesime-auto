import { Router } from "express";
import rateLimit from "express-rate-limit";
import { listerAvisPublics, soumettreAvis } from "../controllers/avis.controller.js";
import { validerAvis } from "../validators/avis.validator.js";

const router = Router();

const limiteAvis = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Trop d'avis envoyés. Veuillez réessayer dans quelques minutes.",
  },
});

/*
 * GET /api/avis
 *
 * Retourne uniquement les avis APPROUVE, du plus récent au plus ancien.
 * Les informations privées (téléphone et e-mail) ne sont jamais exposées.
 */
router.get("/", listerAvisPublics);

/*
 * POST /api/avis
 *
 * Content-Type : application/json.
 *
 * Avis textuel :
 * {
 *   "nom": "Dupont",
 *   "prenom": "Jean",
 *   "telephone": "0601020304",
 *   "email": "jean.dupont@example.com",
 *   "lieu": "Alger",
 *   "commentaire": "Très bon accueil."
 * }
 *
 * Le commentaire, la note, ou les deux peuvent être envoyés. La note doit
 * être comprise entre 1 et 5, par pas de 0,5. Le statut n'est jamais accepté
 * du client : tout nouvel avis est enregistré EN_ATTENTE.
 * Limite anti-spam : 5 envois par IP sur 15 minutes (HTTP 429 ensuite).
 * Succès : HTTP 201. Données invalides : HTTP 400. Erreur serveur : HTTP 500.
 */
router.post("/", limiteAvis, validerAvis, soumettreAvis);

export default router;
