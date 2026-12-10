import { Router } from "express";
import { listerAvisAdmin, modifierStatutAvisAdmin } from "../controllers/avis-admin.controller.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";
import {
  validerFiltreAvisAdmin,
  validerStatutAvisAdmin,
} from "../validators/avis-admin.validator.js";

const router = Router();

router.use(requireAdmin);

// GET /api/admin/avis?statut=EN_ATTENTE&page=1&limit=20
router.get("/", validerFiltreAvisAdmin, listerAvisAdmin);

// PATCH /api/admin/avis/:id/statut avec { "statut": "APPROUVE" } ou "REFUSE".
router.patch("/:id/statut", validerStatutAvisAdmin, modifierStatutAvisAdmin);

export default router;
