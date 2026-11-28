import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const vehicleUploadsDirectory = path.resolve(
  fileURLToPath(new URL("../../uploads/vehicules", import.meta.url)),
);

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validerIdentifiant(valeur, message) {
  const id = Number.parseInt(valeur, 10);

  if (!Number.isSafeInteger(id) || id < 1 || String(id) !== String(valeur)) {
    return erreurValidation(message);
  }

  return null;
}

function cheminUploadSecurise(fichier) {
  if (!fichier?.path) return null;

  const chemin = path.resolve(fichier.path);
  const racine = path.resolve(vehicleUploadsDirectory);

  if (!chemin.startsWith(`${racine}${path.sep}`)) return null;
  return chemin;
}

async function transmettreErreurAvecNettoyage(request, next, error) {
  const chemin = cheminUploadSecurise(request.file);

  if (chemin) {
    await fs.unlink(chemin).catch(() => undefined);
  }

  return next(error);
}

export function validerVehiculeId(request, _response, next) {
  const error = validerIdentifiant(
    request.params.vehiculeId,
    "L'identifiant du véhicule est invalide.",
  );

  if (error) return next(error);
  return next();
}

export function validerImageId(request, _response, next) {
  const error = validerIdentifiant(
    request.params.imageId,
    "L'identifiant de l'image est invalide.",
  );

  if (error) return next(error);
  return next();
}

function validerTexteAlternatif(valeur) {
  if (valeur !== undefined && valeur !== null && typeof valeur !== "string") {
    return "texteAlternatif doit être une chaîne de caractères.";
  }

  if (typeof valeur === "string" && valeur.trim().length > 255) {
    return "texteAlternatif ne doit pas dépasser 255 caractères.";
  }

  return null;
}

function validerOrdreAffichage(valeur) {
  const ordre = Number(valeur);

  if (!Number.isInteger(ordre) || ordre < 0) {
    return "ordreAffichage doit être un entier positif ou nul.";
  }

  return null;
}

function validerEstPrincipale(valeur) {
  if (![true, false, "true", "false", "1", "0", 1, 0].includes(valeur)) {
    return "estPrincipale doit être un booléen valide.";
  }

  return null;
}

export async function validerCreationImageVehicule(request, _response, next) {
  if (!request.file) {
    return next(erreurValidation("Un fichier image est obligatoire."));
  }

  const erreurs = [
    validerTexteAlternatif(request.body?.texteAlternatif),
    request.body?.ordreAffichage === undefined
      ? null
      : validerOrdreAffichage(request.body.ordreAffichage),
    request.body?.estPrincipale === undefined
      ? null
      : validerEstPrincipale(request.body.estPrincipale),
  ].filter(Boolean);

  if (erreurs.length > 0) {
    return transmettreErreurAvecNettoyage(request, next, erreurValidation(erreurs.join(" ")));
  }

  return next();
}

export function validerModificationImageVehicule(request, _response, next) {
  const body = request.body ?? {};

  if (Object.keys(body).length === 0) {
    return next(erreurValidation("Au moins un champ doit être fourni pour modifier une image."));
  }

  const erreurs = [
    validerTexteAlternatif(body.texteAlternatif),
    body.ordreAffichage === undefined ? null : validerOrdreAffichage(body.ordreAffichage),
    body.estPrincipale === undefined ? null : validerEstPrincipale(body.estPrincipale),
  ].filter(Boolean);

  if (erreurs.length > 0) return next(erreurValidation(erreurs.join(" ")));

  return next();
}
