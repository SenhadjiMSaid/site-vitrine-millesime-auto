import { Router } from "express";
import rateLimit from "express-rate-limit";
import { envoyerMessageContact } from "../controllers/contact.controller.js";
import { validerContact } from "../validators/contact.validator.js";

const router = Router();

const limiteContact = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Trop de messages envoyés. Veuillez réessayer dans quelques minutes.",
  },
});

/*
 * POST /api/contact
 *
 * Rôle : envoyer un message du formulaire public au garage par e-mail.
 * Content-Type : application/json.
 *
 * Champs obligatoires :
 * - nom : chaîne non vide, 100 caractères maximum ;
 * - email : adresse e-mail valide, 254 caractères maximum ;
 * - sujet : chaîne non vide, 150 caractères maximum ;
 * - message : chaîne non vide, 5 000 caractères maximum.
 *
 * Champ facultatif :
 * - telephone : chaîne de 30 caractères maximum.
 *
 * Champ honeypot facultatif :
 * - website : doit rester vide. Il est destiné aux robots et ne doit pas être
 *   affiché comme un champ visible dans le formulaire frontend. Une valeur
 *   remplie est rejetée avec HTTP 400.
 *
 * Exemple JSON :
 * {
 *   "nom": "Jean Dupont",
 *   "email": "jean.dupont@example.com",
 *   "telephone": "0601020304",
 *   "sujet": "Demande d'information",
 *   "message": "Bonjour, je souhaite avoir plus d'informations."
 * }
 *
 * Succès : HTTP 200 avec { "message": "Votre message a été envoyé avec succès." }.
 * L'adresse du visiteur est utilisée comme replyTo, jamais comme expéditeur.
 *
 * Erreurs :
 * - 400 : données absentes, types invalides, e-mail invalide, champ trop long
 *   ou honeypot rempli ;
 * - 429 : plus de 5 requêtes depuis la même IP en 15 minutes ;
 * - 503 : SMTP absent, mal configuré ou indisponible. Aucun détail sensible
 *   de la configuration SMTP n'est renvoyé au frontend.
 */
router.post("/", limiteContact, validerContact, envoyerMessageContact);

export default router;
