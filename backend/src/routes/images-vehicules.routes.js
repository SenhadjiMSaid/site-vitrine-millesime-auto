import { Router } from "express";
import {
  ajouterImageVehicule,
  listerImagesVehicule,
  modifierImageVehicule,
  obtenirImageVehicule,
  supprimerImageVehicule,
} from "../controllers/images-vehicules.controller.js";
import { uploadImage } from "../middlewares/upload-image.middleware.js";
import {
  validerCreationImageVehicule,
  validerImageId,
  validerModificationImageVehicule,
  validerVehiculeId,
} from "../validators/image-vehicule.validator.js";
import { requireAdmin } from "../middlewares/auth.middleware.js";

/** Crée les routes d'images d'une catégorie de véhicules. */
export function creerRoutesImagesVehicules(categorie) {
  const router = Router({ mergeParams: true });

  router.get("/", validerVehiculeId, listerImagesVehicule(categorie));
  router.post(
    "/",
    requireAdmin,
    validerVehiculeId,
    uploadImage.single("image"),
    validerCreationImageVehicule,
    ajouterImageVehicule(categorie),
  );
  router.get(
    "/:imageId",
    validerVehiculeId,
    validerImageId,
    obtenirImageVehicule(categorie),
  );
  router.put(
    "/:imageId",
    requireAdmin,
    validerVehiculeId,
    validerImageId,
    validerModificationImageVehicule,
    modifierImageVehicule(categorie),
  );
  router.delete(
    "/:imageId",
    requireAdmin,
    validerVehiculeId,
    validerImageId,
    supprimerImageVehicule(categorie),
  );

  return router;
}
