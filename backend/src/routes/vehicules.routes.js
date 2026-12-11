import { Router } from "express";
import {
  creerVehicule,
  listerVehicules,
  modifierVehicule,
  obtenirVehicule,
  supprimerVehicule,
} from "../controllers/vehicules.controller.js";
import { uploadImage } from "../middlewares/upload-image.middleware.js";
import {
  validerCreationVehicule,
  validerFiltresVehicules,
  validerModificationVehicule,
} from "../validators/vehicule.validator.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

/** Crée le routeur CRUD d'une catégorie de véhicules. */
export function creerRoutesVehicules(categorie) {
  const router = Router();

  router.get("/", validerFiltresVehicules, listerVehicules(categorie));
  router.get("/:id", obtenirVehicule(categorie));
  router.post(
    "/",
    requireAdmin,
    uploadImage.fields([
      { name: "images", maxCount: 10 },
      // Compatibilité avec les anciennes requêtes qui envoyaient une seule image.
      { name: "image", maxCount: 1 },
    ]),
    validerCreationVehicule,
    creerVehicule(categorie),
  );
  router.put("/:id", requireAdmin, validerModificationVehicule, modifierVehicule(categorie));
  router.delete("/:id", requireAdmin, supprimerVehicule(categorie));

  return router;
}
