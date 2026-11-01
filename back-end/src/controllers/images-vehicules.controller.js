import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Op, ValidationError } from "sequelize";
import sequelize from "../config/database.js";
import { envoyerBufferCloudinary, supprimerImageCloudinary } from "../config/cloudinary.js";
import { ImageVehicule, Vehicule } from "../models/index.js";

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
  return lireIdentifiant(
    request.params.vehiculeId,
    "L'identifiant du véhicule est invalide.",
  );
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

    if (typeof body.texteAlternatif === "string"
      && body.texteAlternatif.trim().length > 255) {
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
  if (typeof url !== "string" || !url.startsWith(publicUploadsPrefix)) {
    return null;
  }

  let cheminRelatif;
  try {
    cheminRelatif = decodeURIComponent(url.slice(publicUploadsPrefix.length));
  } catch {
    return null;
  }

  const cheminAbsolu = path.resolve(uploadsDirectory, cheminRelatif);
  const cheminRacine = path.resolve(uploadsDirectory);

  if (cheminAbsolu !== cheminRacine
    && !cheminAbsolu.startsWith(`${cheminRacine}${path.sep}`)) {
    return null;
  }

  if (!cheminAbsolu.startsWith(`${vehicleUploadsDirectory}${path.sep}`)) {
    return null;
  }

  return cheminAbsolu;
}

async function supprimerFichierImage(url) {
  const chemin = obtenirCheminFichier(url);

  if (!chemin) return;

  try {
    await fs.unlink(chemin);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function retirerImagePrincipale(vehiculeId, transaction, imageId = null) {
  const where = { vehiculeId, estPrincipale: true };

  if (imageId !== null) where.id = { [Op.ne]: imageId };

  await ImageVehicule.update(
    { estPrincipale: false },
    { where, transaction },
  );
}

async function definirImagePrincipaleSuivante(vehiculeId, transaction) {
  const imageSuivante = await ImageVehicule.findOne({
    where: { vehiculeId },
    order: [["ordreAffichage", "ASC"], ["id", "ASC"]],
    transaction,
  });

  if (imageSuivante) {
    imageSuivante.estPrincipale = true;
    await imageSuivante.save({ transaction });
  }
}

export async function ajouterImageVehicule(request, response) {
  const fichier = request.file;
  let imageEnregistree = false;
  let resultatCloudinary;

  try {
    const vehiculeId = lireVehiculeId(request);
    const vehicule = await Vehicule.findByPk(vehiculeId);

    if (!vehicule) {
      throw Object.assign(new Error("Véhicule introuvable."), { status: 404 });
    }

    if (!fichier) {
      throw erreurValidation("Un fichier image est obligatoire.");
    }

    const donnees = lireDonneesImage(request.body ?? {}, { creation: true });
    resultatCloudinary = await envoyerBufferCloudinary(fichier.buffer, {
      folder: `millesime-auto/vehicules/${vehiculeId}`,
    });

    const transaction = await sequelize.transaction();

    try {
      const nombreImages = await ImageVehicule.count({
        where: { vehiculeId },
        transaction,
      });
      const estPrincipale = nombreImages === 0 || donnees.estPrincipale === true;

      if (estPrincipale) {
        await retirerImagePrincipale(vehiculeId, transaction);
      }

      const image = await ImageVehicule.create({
        vehiculeId,
        url: resultatCloudinary.secure_url,
        cloudinaryPublicId: resultatCloudinary.public_id,
        ...donnees,
        estPrincipale,
      }, { transaction });

      await transaction.commit();
      imageEnregistree = true;

      return response.status(201).json({
        message: "Image ajoutée avec succès.",
        image,
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    if (resultatCloudinary?.public_id && !imageEnregistree) {
      await supprimerImageCloudinary(resultatCloudinary.public_id)
        .catch((suppressionError) => console.error(
          "[cloudinary] Impossible de supprimer l'image après l'échec de l'enregistrement.",
          suppressionError,
        ));
    }

    if (error instanceof ValidationError) {
      return response.status(400).json({ message: "Les informations de l'image sont invalides." });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function listerImagesVehicule(request, response) {
  try {
    const vehiculeId = lireVehiculeId(request);
    const vehicule = await Vehicule.findByPk(vehiculeId);

    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

    const images = await ImageVehicule.findAll({
      where: { vehiculeId },
      order: [["ordreAffichage", "ASC"], ["id", "ASC"]],
    });

    return response.status(200).json({ images });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function obtenirImageVehicule(request, response) {
  try {
    const image = await ImageVehicule.findByPk(lireImageId(request));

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
    const transaction = await sequelize.transaction();

    try {
      const image = await ImageVehicule.findByPk(imageId, { transaction });

      if (!image) {
        await transaction.rollback();
        return response.status(404).json({ message: "Image introuvable." });
      }

      const donnees = lireDonneesImage(request.body ?? {});

      if (donnees.estPrincipale === true) {
        await retirerImagePrincipale(image.vehiculeId, transaction, image.id);
      }

      const etaitPrincipale = image.estPrincipale;
      Object.assign(image, donnees);

      // On évite de laisser un véhicule sans image principale lorsqu'une
      // requête tente de désactiver sa seule image principale.
      if (donnees.estPrincipale === false && etaitPrincipale) {
        await retirerImagePrincipale(image.vehiculeId, transaction, image.id);
        const imageSuivante = await ImageVehicule.findOne({
          where: { vehiculeId: image.vehiculeId, id: { [Op.ne]: image.id } },
          order: [["ordreAffichage", "ASC"], ["id", "ASC"]],
          transaction,
        });

        if (imageSuivante) {
          image.estPrincipale = false;
          imageSuivante.estPrincipale = true;
          await imageSuivante.save({ transaction });
        } else {
          image.estPrincipale = true;
        }
      }

      await image.save({ transaction });
      await transaction.commit();

      return response.status(200).json({
        message: "Image modifiée avec succès.",
        image,
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    if (error instanceof ValidationError) {
      return response.status(400).json({ message: "Les informations de l'image sont invalides." });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function supprimerImageVehicule(request, response) {
  try {
    const imageId = lireImageId(request);
    let image;
    let etaitPrincipale = false;

    image = await ImageVehicule.findByPk(imageId);

    if (!image) return response.status(404).json({ message: "Image introuvable." });

    // Pour Cloudinary, on supprime d'abord la ressource distante afin de
    // conserver la ligne MySQL si cette opération échoue.
    if (image.cloudinaryPublicId) {
      await supprimerImageCloudinary(image.cloudinaryPublicId);
    }

    const transaction = await sequelize.transaction();

    try {
      etaitPrincipale = image.estPrincipale;
      await image.destroy({ transaction });

      if (etaitPrincipale) {
        await retirerImagePrincipale(image.vehiculeId, transaction);
        await definirImagePrincipaleSuivante(image.vehiculeId, transaction);
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    if (!image.cloudinaryPublicId) {
      try {
        await supprimerFichierImage(image.url);
      } catch (error) {
        return response.status(500).json({
          message: "L'image a été supprimée de la base, mais son fichier n'a pas pu être supprimé.",
          error: error.message,
        });
      }
    }

    return response.status(200).json({ message: "Image supprimée avec succès." });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}
