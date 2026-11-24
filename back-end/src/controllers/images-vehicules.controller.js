import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";
import {
  obtenirBucketImages,
  obtenirClientSupabase,
  obtenirUrlPubliqueStorage,
} from "../config/supabase.js";
import { supprimerImageCloudinary } from "../config/cloudinary.js";

const uploadsDirectory = path.resolve(fileURLToPath(new URL("../../uploads", import.meta.url)));
const vehicleUploadsDirectory = path.join(uploadsDirectory, "vehicules");
const publicUploadsPrefix = "/uploads/";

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
  return lireIdentifiant(
    request.params.imageId ?? request.params.id,
    "L'identifiant de l'image est invalide.",
  );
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

function obtenirCheminFichier(url) {
  if (typeof url !== "string" || !url.startsWith(publicUploadsPrefix)) return null;
  let cheminRelatif;
  try {
    cheminRelatif = decodeURIComponent(url.slice(publicUploadsPrefix.length));
  } catch {
    return null;
  }

  const cheminAbsolu = path.resolve(uploadsDirectory, cheminRelatif);
  const cheminRacine = path.resolve(uploadsDirectory);
  if (cheminAbsolu !== cheminRacine
    && !cheminAbsolu.startsWith(`${cheminRacine}${path.sep}`)) return null;
  if (!cheminAbsolu.startsWith(`${vehicleUploadsDirectory}${path.sep}`)) return null;
  return cheminAbsolu;
}

async function supprimerFichierLocal(url) {
  const chemin = obtenirCheminFichier(url);
  if (!chemin) return;
  try {
    await fs.unlink(chemin);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function envoyerImageStorage(fichier, storagePath) {
  const { data, error } = await obtenirClientSupabase()
    .storage
    .from(obtenirBucketImages())
    .upload(storagePath, fichier.buffer, {
      contentType: fichier.mimetype,
      upsert: false,
    });

  if (error || !data?.path) {
    const controlledError = new Error("L'envoi de l'image vers Supabase Storage a échoué.");
    controlledError.status = 503;
    controlledError.code = "SUPABASE_STORAGE_UPLOAD_FAILED";
    controlledError.cause = error;
    throw controlledError;
  }
  return data.path;
}

async function supprimerImageStorage(storagePath) {
  const { error } = await obtenirClientSupabase()
    .storage
    .from(obtenirBucketImages())
    .remove([storagePath]);

  if (error) {
    const controlledError = new Error("La suppression de l'image dans Supabase Storage a échoué.");
    controlledError.status = 503;
    controlledError.code = "SUPABASE_STORAGE_DELETE_FAILED";
    controlledError.cause = error;
    throw controlledError;
  }
}

function estErreurPrisma(error, code) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

async function retirerImagePrincipale(vehiculeId, transaction, imageId = null) {
  const where = { vehiculeId, estPrincipale: true };
  if (imageId !== null) where.id = { not: imageId };
  await transaction.imageVehicule.updateMany({
    where,
    data: { estPrincipale: false },
  });
}

async function definirImagePrincipaleSuivante(vehiculeId, transaction) {
  const imageSuivante = await transaction.imageVehicule.findFirst({
    where: { vehiculeId },
    orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
  });
  if (imageSuivante) {
    await transaction.imageVehicule.update({
      where: { id: imageSuivante.id },
      data: { estPrincipale: true },
    });
  }
}

export async function ajouterImageVehicule(request, response) {
  const fichier = request.file;
  let storagePath;
  let imageEnregistree = false;

  try {
    const vehiculeId = lireVehiculeId(request);
    const vehicule = await prisma.vehicule.findUnique({ where: { id: vehiculeId } });
    if (!vehicule) throw Object.assign(new Error("Véhicule introuvable."), { status: 404 });
    if (!fichier) throw erreurValidation("Un fichier image est obligatoire.");

    const donnees = lireDonneesImage(request.body ?? {}, { creation: true });
    const extension = path.extname(fichier.originalname).toLowerCase();
    storagePath = `vehicules/${vehiculeId}/${randomUUID()}${extension}`;
    await envoyerImageStorage(fichier, storagePath);

    const image = await prisma.$transaction(async (transaction) => {
      const nombreImages = await transaction.imageVehicule.count({ where: { vehiculeId } });
      const estPrincipale = nombreImages === 0 || donnees.estPrincipale === true;
      if (estPrincipale) await retirerImagePrincipale(vehiculeId, transaction);

      return transaction.imageVehicule.create({
        data: {
          vehiculeId,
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
      await supprimerImageStorage(storagePath).catch((cleanupError) => console.error(
        "[supabase] Impossible de supprimer l'image après l'échec de l'enregistrement.",
        cleanupError,
      ));
    }
    if (estErreurPrisma(error, "P2002")) {
      return response.status(409).json({ message: "Cette image existe déjà." });
    }
    if (estErreurPrisma(error, "P2003")) {
      return response.status(400).json({ message: "Le véhicule indiqué est introuvable." });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function listerImagesVehicule(request, response) {
  try {
    const vehiculeId = lireVehiculeId(request);
    const vehicule = await prisma.vehicule.findUnique({ where: { id: vehiculeId } });
    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

    const images = await prisma.imageVehicule.findMany({
      where: { vehiculeId },
      orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
    });
    return response.status(200).json({ images });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function obtenirImageVehicule(request, response) {
  try {
    const image = await prisma.imageVehicule.findUnique({ where: { id: lireImageId(request) } });
    if (!image) return response.status(404).json({ message: "Image introuvable." });
    return response.status(200).json({ image });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function modifierImageVehicule(request, response) {
  try {
    const imageId = lireImageId(request);
    const donnees = lireDonneesImage(request.body ?? {});
    const image = await prisma.$transaction(async (transaction) => {
      const existante = await transaction.imageVehicule.findUnique({ where: { id: imageId } });
      if (!existante) return null;

      const donneesFinales = { ...donnees };
      if (donnees.estPrincipale === true) {
        await retirerImagePrincipale(existante.vehiculeId, transaction, imageId);
      }

      if (donnees.estPrincipale === false && existante.estPrincipale) {
        const imageSuivante = await transaction.imageVehicule.findFirst({
          where: { vehiculeId: existante.vehiculeId, id: { not: imageId } },
          orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
        });
        if (imageSuivante) {
          donneesFinales.estPrincipale = false;
          await transaction.imageVehicule.update({
            where: { id: imageSuivante.id },
            data: { estPrincipale: true },
          });
        } else {
          donneesFinales.estPrincipale = true;
        }
      }

      return transaction.imageVehicule.update({ where: { id: imageId }, data: donneesFinales });
    });

    if (!image) return response.status(404).json({ message: "Image introuvable." });
    return response.status(200).json({ message: "Image modifiée avec succès.", image });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function supprimerImageVehicule(request, response) {
  try {
    const imageId = lireImageId(request);
    const image = await prisma.imageVehicule.findUnique({ where: { id: imageId } });
    if (!image) return response.status(404).json({ message: "Image introuvable." });

    if (image.storagePath) {
      await supprimerImageStorage(image.storagePath);
    } else if (image.cloudinaryPublicId) {
      // Compatibilité avec les anciennes images Cloudinary.
      await supprimerImageCloudinary(image.cloudinaryPublicId);
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.imageVehicule.delete({ where: { id: imageId } });
      if (image.estPrincipale) {
        await definirImagePrincipaleSuivante(image.vehiculeId, transaction);
      }
    });

    if (!image.storagePath && !image.cloudinaryPublicId) {
      try {
        await supprimerFichierLocal(image.url);
      } catch (error) {
        return response.status(500).json({
          message: "L'image a été supprimée de la base, mais son fichier n'a pas pu être supprimé.",
          error: error.message,
        });
      }
    }

    return response.status(200).json({ message: "Image supprimée avec succès." });
  } catch (error) {
    if (estErreurPrisma(error, "P2025")) {
      return response.status(404).json({ message: "Image introuvable." });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}
