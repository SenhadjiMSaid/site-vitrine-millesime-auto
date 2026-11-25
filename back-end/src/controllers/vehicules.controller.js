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

export const CATEGORIES_VEHICULES = {
  neufs: {
    nom: "neufs",
    libelle: "neuf",
    model: "vehiculeNeuf",
    imageModel: "imageVehicule",
    imageForeignKey: "vehiculeNeufId",
    relationImages: "imagesNeuf",
    storagePrefix: "neufs",
  },
  occasions: {
    nom: "occasions",
    libelle: "occasion",
    model: "vehiculeOccasion",
    imageModel: "imageVehicule",
    imageForeignKey: "vehiculeOccasionId",
    relationImages: "imagesOccasion",
    storagePrefix: "occasions",
  },
};

function obtenirCategorie(nom) {
  const categorie = CATEGORIES_VEHICULES[nom];
  if (!categorie) throw new Error(`Catégorie de véhicule inconnue : ${nom}.`);
  return categorie;
}

function obtenirDelegate(categorie) {
  return prisma[categorie.model];
}

function obtenirImageDelegate(categorie) {
  return prisma[categorie.imageModel];
}

function lireIdentifiant(request) {
  const id = Number.parseInt(request.params.id, 10);
  if (!Number.isSafeInteger(id) || id < 1 || String(id) !== request.params.id) {
    const error = new Error("L'identifiant du véhicule est invalide.");
    error.status = 400;
    throw error;
  }
  return id;
}

function construireFiltres(query) {
  const where = {};
  const parseNumber = (nom) => (query[nom] === undefined ? undefined : Number(query[nom]));

  if (query.reference) where.reference = { contains: query.reference.trim() };
  if (query.typeCarburant) where.typeCarburant = query.typeCarburant;
  if (query.typeBoiteVitesse) where.typeBoiteVitesse = query.typeBoiteVitesse;
  if (query.statutCommercial) where.statutCommercial = query.statutCommercial;
  if (query.statutApprovisionnement) where.statutApprovisionnement = query.statutApprovisionnement;
  if (query.marque) where.marque = { contains: query.marque.trim() };
  if (query.modele) where.modele = { contains: query.modele.trim() };

  const filtresNumeriques = [
    ["prixMin", "prixHt", "gte"], ["prixMax", "prixHt", "lte"],
    ["anneeMin", "anneeFabrication", "gte"], ["anneeMax", "anneeFabrication", "lte"],
    ["kilometrageMin", "kilometrageKm", "gte"], ["kilometrageMax", "kilometrageKm", "lte"],
  ];

  for (const [parametre, champ, operateur] of filtresNumeriques) {
    if (query[parametre] !== undefined) {
      const valeur = parseNumber(parametre);
      where[champ] = { ...(where[champ] ?? {}), [operateur]: valeur };
    }
  }

  return where;
}

function lireTri(query) {
  const champs = {
    prix: "prixHt",
    annee: "anneeFabrication",
    kilometrage: "kilometrageKm",
    dateCreation: "createdAt",
  };
  const champ = champs[query.tri] ?? "createdAt";
  const ordre = String(query.ordre ?? "DESC").toUpperCase() === "ASC" ? "asc" : "desc";
  return { [champ]: ordre };
}

function estErreurPrisma(error, code) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

async function supprimerImagesStockage(images) {
  for (const image of images) {
    if (image.storagePath) {
      await supprimerObjetStorage(image.storagePath);
    } else if (image.cloudinaryPublicId) {
      await supprimerImageCloudinary(image.cloudinaryPublicId);
    }
  }
}

function formaterVehiculeAvecImages(vehicule, relationImages) {
  const { [relationImages]: images = [], ...donneesVehicule } = vehicule;
  return { ...donneesVehicule, images };
}

function lireFichiersImages(request) {
  const fichiersImages = request.files?.images ?? [];
  const ancienneImage = request.files?.image ?? [];
  const fichiers = [...fichiersImages, ...ancienneImage];

  if (fichiers.length > 10) {
    const error = new Error("Un véhicule ne peut pas posséder plus de 10 images.");
    error.status = 400;
    throw error;
  }

  return fichiers;
}

export function listerVehicules(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function listerVehiculesCategorie(request, response) {
    try {
      const { page, limit } = request.pagination;
      const offset = (page - 1) * limit;
      const where = construireFiltres(request.query);
      const delegate = obtenirDelegate(categorie);

      const [vehicules, total] = await Promise.all([
        delegate.findMany({
          where,
          orderBy: lireTri(request.query),
          skip: offset,
          take: limit,
          include: {
            [categorie.relationImages]: {
              orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
            },
          },
        }),
        delegate.count({ where }),
      ]);

      return response.status(200).json({
        vehicules: vehicules.map((vehicule) => formaterVehiculeAvecImages(
          vehicule,
          categorie.relationImages,
        )),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      return response.status(500).json({ error: error.message });
    }
  };
}

export function obtenirVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function obtenirVehiculeCategorie(request, response) {
    try {
      const vehicule = await obtenirDelegate(categorie).findUnique({
        where: { id: lireIdentifiant(request) },
        include: {
          [categorie.relationImages]: {
            orderBy: [{ ordreAffichage: "asc" }, { id: "asc" }],
          },
        },
      });

      if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });
      return response.status(200).json({
        vehicule: formaterVehiculeAvecImages(vehicule, categorie.relationImages),
      });
    } catch (error) {
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function creerVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function creerVehiculeCategorie(request, response) {
    let vehiculeCree;
    const storagePaths = [];

    try {
      vehiculeCree = await obtenirDelegate(categorie).create({ data: request.body });
      const fichiers = lireFichiersImages(request);

      if (fichiers.length === 0) {
        return response.status(201).json({
          message: "Véhicule créé avec succès.",
          vehicule: { ...vehiculeCree, images: [] },
        });
      }

      const donneesImages = [];
      for (const [ordreAffichage, fichier] of fichiers.entries()) {
        const extension = path.extname(fichier.originalname).toLowerCase();
        const storagePath = `${categorie.storagePrefix}/${vehiculeCree.id}/${randomUUID()}${extension}`;

        await envoyerBufferStorage(fichier.buffer, storagePath, fichier.mimetype);
        storagePaths.push(storagePath);
        donneesImages.push({
          [categorie.imageForeignKey]: vehiculeCree.id,
          url: obtenirUrlPubliqueStorage(storagePath),
          storagePath,
          texteAlternatif: `Photo de ${vehiculeCree.marque} ${vehiculeCree.modele}`,
          estPrincipale: ordreAffichage === 0,
          ordreAffichage,
        });
      }

      const images = await prisma.$transaction(async (transaction) => {
        const imagesCreees = [];
        for (const donneesImage of donneesImages) {
          imagesCreees.push(await transaction[categorie.imageModel].create({
            data: donneesImage,
          }));
        }
        return imagesCreees;
      });

      return response.status(201).json({
        message: "Véhicule créé avec succès.",
        vehicule: { ...vehiculeCree, images },
      });
    } catch (error) {
      for (const storagePath of storagePaths) {
        await supprimerObjetStorage(storagePath).catch((cleanupError) => console.error(
          "[supabase] Nettoyage impossible après l'échec de création du véhicule.",
          cleanupError,
        ));
      }

      if (vehiculeCree) {
        await obtenirDelegate(categorie).delete({ where: { id: vehiculeCree.id } }).catch(
          (cleanupError) => console.error(
            "[database] Nettoyage impossible après l'échec de création du véhicule.",
            cleanupError,
          ),
        );
      }

      if (estErreurPrisma(error, "P2002")) {
        return response.status(409).json({ message: "Cette référence de véhicule existe déjà." });
      }
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function modifierVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function modifierVehiculeCategorie(request, response) {
    try {
      const vehicule = await obtenirDelegate(categorie).update({
        where: { id: lireIdentifiant(request) },
        data: request.body,
        include: { [categorie.relationImages]: true },
      });
      return response.status(200).json({ message: "Véhicule modifié avec succès.", vehicule });
    } catch (error) {
      if (estErreurPrisma(error, "P2025")) {
        return response.status(404).json({ message: "Véhicule introuvable." });
      }
      if (estErreurPrisma(error, "P2002")) {
        return response.status(409).json({ message: "Cette référence de véhicule existe déjà." });
      }
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}

export function supprimerVehicule(categorieNom) {
  const categorie = obtenirCategorie(categorieNom);

  return async function supprimerVehiculeCategorie(request, response) {
    try {
      const id = lireIdentifiant(request);
      const vehicule = await obtenirDelegate(categorie).findUnique({
        where: { id },
        include: { [categorie.relationImages]: true },
      });
      if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });

      await supprimerImagesStockage(vehicule[categorie.relationImages]);
      await obtenirDelegate(categorie).delete({ where: { id } });
      return response.status(200).json({ message: "Véhicule supprimé avec succès." });
    } catch (error) {
      if (estErreurPrisma(error, "P2025")) {
        return response.status(404).json({ message: "Véhicule introuvable." });
      }
      if (error.status) return response.status(error.status).json({ message: error.message });
      return response.status(500).json({ error: error.message });
    }
  };
}
