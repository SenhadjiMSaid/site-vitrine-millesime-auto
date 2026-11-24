import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";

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
  if (query.typeVehicule) where.typeVehicule = query.typeVehicule;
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

/** Liste les véhicules avec les filtres, la pagination et le tri existants. */
export async function listerVehicules(request, response) {
  try {
    const { page, limit } = request.pagination;
    const offset = (page - 1) * limit;
    const where = construireFiltres(request.query);

    const [vehicules, total] = await Promise.all([
      prisma.vehicule.findMany({
        where,
        orderBy: lireTri(request.query),
        skip: offset,
        take: limit,
      }),
      prisma.vehicule.count({ where }),
    ]);

    return response.status(200).json({
      vehicules,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
}

export async function obtenirVehicule(request, response) {
  try {
    const vehicule = await prisma.vehicule.findUnique({
      where: { id: lireIdentifiant(request) },
      include: { images: true },
    });

    if (!vehicule) return response.status(404).json({ message: "Véhicule introuvable." });
    return response.status(200).json({ vehicule });
  } catch (error) {
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function creerVehicule(request, response) {
  try {
    const vehicule = await prisma.vehicule.create({
      data: request.body,
      include: { images: true },
    });
    return response.status(201).json({ message: "Véhicule créé avec succès.", vehicule });
  } catch (error) {
    if (estErreurPrisma(error, "P2002")) {
      return response.status(409).json({ message: "Cette référence de véhicule existe déjà." });
    }
    if (estErreurPrisma(error, "P2003")) {
      return response.status(400).json({ message: "La relation du véhicule est invalide." });
    }
    if (error.status) return response.status(error.status).json({ message: error.message });
    return response.status(500).json({ error: error.message });
  }
}

export async function modifierVehicule(request, response) {
  try {
    const id = lireIdentifiant(request);
    const vehicule = await prisma.vehicule.update({
      where: { id },
      data: request.body,
      include: { images: true },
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
}

export async function supprimerVehicule(request, response) {
  try {
    await prisma.vehicule.delete({ where: { id: lireIdentifiant(request) } });
    return response.status(200).json({ message: "Véhicule supprimé avec succès." });
  } catch (error) {
    if (estErreurPrisma(error, "P2025")) {
      return response.status(404).json({ message: "Véhicule introuvable." });
    }
    if (estErreurPrisma(error, "P2003")) {
      return response.status(409).json({
        message: "Ce véhicule ne peut pas être supprimé car il est utilisé par une autre ressource.",
      });
    }
    return response.status(500).json({ error: error.message });
  }
}
