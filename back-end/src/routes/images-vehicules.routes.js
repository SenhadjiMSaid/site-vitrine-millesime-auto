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

const router = Router({ mergeParams: true });

/*
 * Toutes les routes de ce fichier sont montées par l'application sous :
 * /api/vehicules/:vehiculeId/images
 *
 * Le paramètre :vehiculeId est donc disponible dans req.params grâce à
 * mergeParams: true. Les réponses suivent la structure renvoyée par le
 * contrôleur : une image est généralement dans la propriété "image" et une
 * collection dans la propriété "images".
 */


/*
 * GET /api/vehicules/:vehiculeId/images
 *
 * Rôle : récupérer toutes les images associées à un véhicule.
 *
 * Utilisation frontend : afficher la galerie d'un véhicule, sa miniature et
 * son image principale sur une page de détail ou dans un formulaire admin.
 *
 * Paramètres URL :
 * - vehiculeId : identifiant numérique entier strictement positif du véhicule.
 *
 * Corps de la requête : aucun corps et aucun paramètre de requête nécessaire.

 * Les images sont triées par ordreAffichage croissant, puis par id croissant
 * lorsque plusieurs images ont le même ordre. L'image principale est celle
 * dont estPrincipale vaut true. Si le véhicule n'a aucune image, la réponse
 * reste HTTP 200 avec un tableau images vide.
 *
 */

router.get("/", validerVehiculeId, listerImagesVehicule);

/*
 * POST /api/vehicules/:vehiculeId/images
 *
 * Rôle : ajouter une image à un véhicule existant.
 * Utilisation frontend : formulaire d'ajout d'une photo dans l'administration.
 *
 * Corps attendu : multipart/form-data, et non application/json.
 * - image : fichier obligatoire, envoyé sous le nom exact "image".
 * - texteAlternatif : texte facultatif, chaîne de 255 caractères maximum.
 * - ordreAffichage : entier facultatif >= 0 ; sa valeur par défaut est 0.
 * - estPrincipale : facultatif ; booléen ou valeur convertible acceptée par le
 *   validateur (true, false, "true", "false", 1 ou 0).
 *
 * Formats de fichier acceptés : JPEG/JPG, PNG et WEBP. La taille maximale est
 * de 5 MiB. Le chemin Storage est généré côté serveur sous
 * vehicules/<vehiculeId>/<uuid>.<extension>. L'URL renvoyée est l'URL publique
 * Supabase Storage.
 *
 * Règles particulières :
 * - La première image d'un véhicule devient automatiquement principale, même
 *   si estPrincipale n'est pas fourni ou vaut false.
 * - Si estPrincipale vaut true pour une nouvelle image, l'ancienne image
 *   principale perd ce statut.
 * - Plusieurs images peuvent être associées au même véhicule.
 */


router.post(
  "/",
  validerVehiculeId,
  uploadImage.single("image"),
  validerCreationImageVehicule,
  ajouterImageVehicule,
);

/*
 * GET /api/vehicules/:vehiculeId/images/:imageId
 *
 * Rôle : récupérer les informations d'une image précise.
 * Utilisation frontend : consulter les métadonnées d'une image avant son
 * édition ou afficher son détail dans l'administration.
 *
 * Paramètres URL :
 * - vehiculeId : identifiant numérique positif du véhicule dans l'URL.
 * - imageId : identifiant numérique positif de l'image.
 *
 * Corps de la requête : aucun.
 * Succès : HTTP 200, sous la forme { "image": { ... } }.
 *
 * Limitation actuelle : le contrôleur recherche l'image avec imageId, mais ne
 * vérifie pas que son vehiculeId correspond au vehiculeId présent dans l'URL.
 * Le frontend doit donc utiliser l'imageId du bon véhicule ; cette vérification
 * d'appartenance n'est pas encore implémentée côté backend.
 *
 */

router.get("/:imageId", validerVehiculeId, validerImageId, obtenirImageVehicule);

/*
 * PUT /api/vehicules/:vehiculeId/images/:imageId
 *
 * Rôle : modifier les métadonnées d'une image existante.
 * Utilisation frontend : modifier le texte alternatif, l'ordre de la galerie
 * ou l'image principale depuis un formulaire d'administration.
 *
 * Corps attendu : application/json. Au moins un champ doit être fourni :
 * - texteAlternatif : chaîne de 255 caractères maximum ;
 * - ordreAffichage : entier >= 0 ;
 * - estPrincipale : booléen ou valeur convertible acceptée par le validateur.
 *
 * Le fichier physique ne peut pas être remplacé avec cette route. vehiculeId
 * ne peut pas être modifié. Pour changer le fichier, aucune route de remplacement
 * n'est actuellement implémentée.
 *
 * Règles particulières :
 * - estPrincipale=true retire le statut principal aux autres images.
 * - Si l'image principale est désactivée, une autre image est promue selon le
 *   plus petit ordreAffichage, puis le plus petit id.
 * - S'il n'existe aucune autre image, l'image reste principale.
 *
 * Limitation actuelle : comme pour GET, l'appartenance de imageId au
 * vehiculeId imbriqué n'est pas vérifiée par le contrôleur.
 *
 * Exemple :
 * fetch("/api/vehicules/12/images/35", {
 *   method: "PUT",
 *   headers: { "Content-Type": "application/json" },
 *   body: JSON.stringify({ estPrincipale: true, ordreAffichage: 0 })
 * });
 */
router.put(
  "/:imageId",
  validerVehiculeId,
  validerImageId,
  validerModificationImageVehicule,
  modifierImageVehicule,
);


/*
 * DELETE /api/vehicules/:vehiculeId/images/:imageId
 *
 * Rôle : supprimer une image et son fichier distant ou local.
 * Utilisation frontend : retirer définitivement une photo depuis l'interface
 * d'administration, après confirmation de l'utilisateur.
 *
 * Paramètres URL : vehiculeId et imageId sont des identifiants positifs.
 * Corps de la requête : aucun.
 *
 * Règles particulières :
 * - Si l'image supprimée était principale, une autre image est choisie comme
 *   principale selon le plus petit ordreAffichage, puis le plus petit id.
 * - Si c'était la dernière image, le véhicule n'a plus d'image principale.
 * - Pour une image Supabase Storage ou Cloudinary, le fichier distant est
 *   supprimé avant la ligne en base. En cas d'échec distant, la ligne reste
 *   conservée et le frontend reçoit une erreur contrôlée.
 * - Pour une ancienne image locale, la ligne est supprimée avant le fichier.
 *
 * Erreurs possibles : 400 pour un identifiant invalide, 404 si l'image
 * n'existe pas, et 500 pour une erreur de base ou de suppression du fichier.
 *
 * Limitation actuelle : le contrôleur ne vérifie pas que imageId appartient au
 * vehiculeId fourni dans l'URL. Le frontend doit donc conserver cette cohérence.
 *
 * Exemple :
 * fetch("/api/vehicules/12/images/35", { method: "DELETE" });
 */


router.delete(
  "/:imageId",
  validerVehiculeId,
  validerImageId,
  supprimerImageVehicule,
);

export default router;
