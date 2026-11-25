import { Prisma } from "@prisma/client";
import path from "node:path";
import { randomUUID } from "node:crypto";
import prisma from "../config/prisma.js";
import {
  envoyerBufferStorage,
  obtenirUrlPubliqueStorage,
  supprimerObjetStorage,
} from "../config/supabase.js";
import { supprimerImageCloudinary } from "../config/cloudinary.js";
import { CATEGORIES_VEHICULES } from "./vehicules.controller.js";

function obtenirCategorie(nom) {
  const categorie = CATEGORIES_VEHICULES[nom];
  if (!categorie) throw new Error(`Catégorie de véhicule inconnue : ${nom}.`);
  return categorie;
}

function lireIdentifiant(valeur, message) {
  const id = Number.parseInt(valeur, 10);
  if (!Number.isSafeInteger(id) || id < 1 || String(id) !== String(valeur)) {
    const error = new Error(message);
    error.status = 400;
    throw error;
  }
  return id;
}

function lireVehiculeId(request) {
  return lireIdentifiant(request.params.vehiculeId, "L'identifiant du véhicule est invalide.");
}

function lireImageId(request) {
  return lireIdentifiant(request.params.imageId, "L'identifiant de l'image est invalide.");
}

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function lireBooleen(valeur, nom) {
  if (valeur === true || valeur === false) return valeur;
  if (valeur === "true" || valeur === "1" || valeur === 1) return true;
  if (valeur === "false" || valeur === "0" || valeur === 0) return false;
  throw erreurValidation(`${nom} doit être un booléen valide.`);
}

function lireOrdreAffichage(valeur) {
  const ordre = Number(valeur);
  if (!Number.isInteger(ordre) || ordre < 0) {
    throw erreurValidation("ordreAffichage doit être un entier positif ou nul.");
  }
  return ordre;
}

function lireDonneesImage(body, { creation = false } = {}) {
  const donnees = {};

  if (creation || body.texteAlternatif !== undefined) {
    if (body.texteAlternatif !== undefined && body.texteAlternatif !== null
      && typeof body.texteAlternatif !== "string") {
      throw erreurValidation("texteAlternatif doit être une chaîne de caractères.");
    }
    if (typeof body.texteAlternatif === "string" && body.texteAlternatif.trim().length > 255) {
      throw erreurValidation("texteAlternatif ne doit pas dépasser 255 caractères.");
    }
    donnees.texteAlternatif = typeof body.texteAlternatif === "string"
      ? body.texteAlternatif.trim()
      : body.texteAlternatif ?? null;
  }

  if (creation || body.ordreAffichage !== undefined) {
    donnees.ordreAffichage = body.ordreAffichage === undefined
      ? 0
      : lireOrdreAffichage(body.ordreAffichage);
  }

  if (body.estPrincipale !== undefined) {
    donnees.estPrincipale = lireBooleen(body.estPrincipale, "estPrincipale");
  }

  if (!creation && Object.keys(donnees).length === 0) {
    throw erreurValidation("Au moins une information d'image doit être fournie.");
  }

  return donnees;
}

function obtenirDelegateImage(categorie) {
  return prisma[categorie.imageModel];
}

function estErreurPrisma(error, code) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

async function retirerImagePrincipale(categorie, vehiculeId, transaction, imageId = null) {
  const where = { [categorie.imageForeignKey]: vehiculeId, estPrincipale: true };
  if (imageId !== null) where.id = { not: imageId };
  await transaction[categorie.imageModel].updateMany({
    where,
    data: { estPrincipale: false },
  });
}

async function definirImagePrincipaleSuivante(categorie, vehiculeId, transaction) {
  const imageSuivante = await transaction[categorie.imageModel].findFirst({
    where: { [categorie.imageForeignKey]: vehiculeId },
    orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
  });
  if (imageSuivante) {
    await transaction[categorie.imageModel].update({
      where: { id: imageSuivante.id },
      data: { estPrincipale: true },
    });
  }
}

export function ajouterImageVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function ajouterImageCategorie(request, response) {
    const fichier = request.file;
    let storagePath;
    let imageEnregistree = false;

    try {
      const vehiculeId = lireVehiculeId(request);
      const vehicule = await prisma[categorie.model].findUnique({ where: { id: vehiculeId } });
      if (!vehicule) throw Object.assign(new Error("Véhicule introuvable."), { status: 404 });
      if (!fichier) throw erreurValidation("Un fichier image est obligatoire.");

      const donnees = lireDonneesImage(request.body ?? {}, { creation: true });
      const extension = path.extname(fichier.originalname).toLowerCase();
      storagePath = `${categorie.storagePrefix}/${vehiculeId}/${randomUUID()}${extension}`;
      await envoyerBufferStorage(fichier.buffer, storagePath, fichier.mimetype);

      const image = await prisma.$transaction(async (transaction) => {
        const nombreImages = await transaction[categorie.imageModel].count({
          where: { [categorie.imageForeignKey]: vehiculeId },
        });
        const estPrincipale = nombreImages === 0 || donnees.estPrincipale === true;
        if (estPrincipale) await retirerImagePrincipale(categorie, vehiculeId, transaction);

        return transaction[categorie.imageModel].create({
          data: {
            [categorie.imageForeignKey]: vehiculeId,
            url: obtenirUrlPubliqueStorage(storagePath),
            storagePath,
            cloudinaryPublicId: null,
            ...donnees,
            estPrincipale,
          },
        });
      });
      imageEnregistree = true;
      return response.status(201).json({ message: "Image ajoutée avec succès.", image });
    } catch (error) {
      if (storagePath && !imageEnregistree) {
        await supprimerObjetStorage(storagePath).catch((cleanupError) => console.error(
          "[supabase] Impossible de supprimer l'image après l'échec de l'enregistrement.",
          cleanupError,
        ));
      }
      if (estErreurPrisma(error, "P2003")) {
        return response.status(400).json({ message: "Le véhicule indiqué est introuvable." });
      }
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function listerImagesVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function listerImagesCategorie(request, response) {
    try {
      const vehiculeId = lireVehiculeId(request);
      const vehicule = await prisma[categorie.model].findUnique({ where: { id: vehiculeId } });
      if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

      const images = await obtenirDelegateImage(categorie).findMany({
        where: { [categorie.imageForeignKey]: vehiculeId },
        orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
      });
      return response.status(200).json({ images });
    } catch (error) {
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function obtenirImageVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function obtenirImageCategorie(request, response) {
    try {
      const image = await obtenirDelegateImage(categorie).findFirst({
        where: {
          id: lireImageId(request),
          [categorie.imageForeignKey]: lireVehiculeId(request),
        },
      });
      if (!image) return response.status(404).json({ message: "Image introuvable." });
      return response.status(200).json({ image });
    } catch (error) {
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function modifierImageVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function modifierImageCategorie(request, response) {
    try {
      const vehiculeId = lireVehiculeId(request);
      const imageId = lireImageId(request);
      const donnees = lireDonneesImage(request.body ?? {});
      const image = await prisma.$transaction(async (transaction) => {
        const existante = await transaction[categorie.imageModel].findFirst({
          where: { id: imageId, [categorie.imageForeignKey]: vehiculeId },
        });
        if (!existante) return null;

        const donneesFinales = { ...donnees };
        if (donnees.estPrincipale === true) {
          await retirerImagePrincipale(categorie, vehiculeId, transaction, imageId);
        }

        if (donnees.estPrincipale === false && existante.estPrincipale) {
          const imageSuivante = await transaction[categorie.imageModel].findFirst({
            where: { [categorie.imageForeignKey]: vehiculeId, id: { not: imageId } },
            orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
          });
          if (imageSuivante) {
            donneesFinales.estPrincipale = false;
            await transaction[categorie.imageModel].update({
              where: { id: imageSuivante.id },
              data: { estPrincipale: true },
            });
          } else {
            donneesFinales.estPrincipale = true;
          }
        }

        return transaction[categorie.imageModel].update({
          where: { id: imageId },
          data: donneesFinales,
        });
      });

      if (!image) return response.status(404).json({ message: "Image introuvable." });
      return response.status(200).json({ message: "Image modifiée avec succès.", image });
    } catch (error) {
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function supprimerImageVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function supprimerImageCategorie(request, response) {
    try {
      const vehiculeId = lireVehiculeId(request);
      const imageId = lireImageId(request);
      const image = await obtenirDelegateImage(categorie).findFirst({
        where: { id: imageId, [categorie.imageForeignKey]: vehiculeId },
      });
      if (!image) return response.status(404).json({ message: "Image introuvable." });

      if (image.storagePath) await supprimerObjetStorage(image.storagePath);
      else if (image.cloudinaryPublicId) await supprimerImageCloudinary(image.cloudinaryPublicId);

      await prisma.$transaction(async (transaction) => {
        await transaction[categorie.imageModel].delete({ where: { id: imageId } });
        if (image.estPrincipale) {
          await definirImagePrincipaleSuivante(categorie, vehiculeId, transaction);
        }
      });

      return response.status(200).json({ message: "Image supprimée avec succès." });
    } catch (error) {
      if (estErreurPrisma(error, "P2025")) {
        return response.status(404).json({ message: "Image introuvable." });
      }
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}
