import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  connecterAdministrateur,
  deconnecterAdministrateur,
  obtenirSessionAdministrateur,
} from "../controllers/auth.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import { validerConnexion } from "../validators/auth.validator.js";

const router = Router();

const limiterConnexion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Trop de tentatives. Veuillez réessayer plus tard." },
});

router.post("/login", limiterConnexion, validerConnexion, connecterAdministrateur);
router.post("/logout", deconnecterAdministrateur);
router.get("/me", requireAdmin, obtenirSessionAdministrateur);

export default router;
