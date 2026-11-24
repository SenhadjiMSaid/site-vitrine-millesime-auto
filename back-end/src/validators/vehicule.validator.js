import {
  STATUTS_APPROVISIONNEMENT,
  STATUTS_COMMERCIAL,
  TYPES_BOITE_VITESSE,
  TYPES_CARBURANT,
  TYPES_VEHICULE,
} from "../constants/vehicule.js";
import { normaliserNom } from "../models/helpers.js";

const attributsVehicule = [
  "reference",
  "marque",
  "modele",
  "typeVehicule",
  "anneeFabrication",
  "typeCarburant",
  "typeBoiteVitesse",
  "kilometrageKm",
  "puissanceCh",
  "couleur",
  "nombrePortes",
  "nombrePlaces",
  "prixHt",
  "statutCommercial",
  "statutApprovisionnement",
  "estMisEnAvant",
  "description",
];

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function entierPositif(valeur, nom) {
  const nombre = Number(valeur);
  if (!Number.isInteger(nombre) || nombre < 1) {
    return `${nom} doit être un entier positif.`;
  }
  return null;
}

function nombreNonNegatif(valeur, nom) {
  const nombre = Number(valeur);
  if (!Number.isFinite(nombre) || nombre < 0) {
    return `${nom} doit être un nombre positif ou nul.`;
  }
  return null;
}

function enumValide(valeur, valeurs, nom) {
  if (!valeurs.includes(valeur)) {
    return `${nom} contient une valeur invalide.`;
  }
  return null;
}

function validerChamps(champs, { creation = false } = {}) {
  const erreurs = [];
  const obligatoire = (nom, message) => {
    if (creation && (champs[nom] === undefined || champs[nom] === null || champs[nom] === "")) {
      erreurs.push(message);
    }
  };

  obligatoire("reference", "La référence est obligatoire.");
  obligatoire("marque", "La marque est obligatoire.");
  obligatoire("modele", "Le modèle est obligatoire.");
  obligatoire("typeVehicule", "Le type de véhicule est obligatoire.");
  obligatoire("anneeFabrication", "L'année de fabrication est obligatoire.");
  obligatoire("typeCarburant", "Le type de carburant est obligatoire.");
  obligatoire("typeBoiteVitesse", "Le type de boîte de vitesses est obligatoire.");
  obligatoire("prixHt", "Le prix HT est obligatoire.");

  if (champs.reference !== undefined) {
    if (typeof champs.reference !== "string" || champs.reference.trim() === "") {
      erreurs.push("La référence doit être une chaîne non vide.");
    } else if (champs.reference.trim().length > 32) {
      erreurs.push("La référence ne doit pas dépasser 32 caractères.");
    }
  }

  for (const [champ, nom, longueur] of [["marque", "marque", 100], ["modele", "modele", 120]]) {
    if (champs[champ] !== undefined) {
      if (typeof champs[champ] !== "string" || champs[champ].trim() === "") {
        erreurs.push(`${nom} doit être une chaîne non vide.`);
      } else if (champs[champ].trim().length > longueur) {
        erreurs.push(`${nom} ne doit pas dépasser ${longueur} caractères.`);
      }
    }
  }

  if (champs.typeVehicule !== undefined) {
    const erreur = enumValide(champs.typeVehicule, TYPES_VEHICULE, "typeVehicule");
    if (erreur) erreurs.push(erreur);
  }

  if (champs.anneeFabrication !== undefined) {
    const annee = Number(champs.anneeFabrication);
    if (!Number.isInteger(annee) || annee < 1900) {
      erreurs.push("anneeFabrication doit être un entier supérieur ou égal à 1900.");
    }
  }

  if (champs.typeCarburant !== undefined) {
    const erreur = enumValide(champs.typeCarburant, TYPES_CARBURANT, "typeCarburant");
    if (erreur) erreurs.push(erreur);
  }

  if (champs.typeBoiteVitesse !== undefined) {
    const erreur = enumValide(champs.typeBoiteVitesse, TYPES_BOITE_VITESSE, "typeBoiteVitesse");
    if (erreur) erreurs.push(erreur);
  }

  for (const [champ, nom] of [["kilometrageKm", "kilometrageKm"], ["prixHt", "prixHt"]]) {
    if (champs[champ] !== undefined && champs[champ] !== null) {
      const erreur = nombreNonNegatif(champs[champ], nom);
      if (erreur) erreurs.push(erreur);
    }
  }

  for (const [champ, nom] of [["puissanceCh", "puissanceCh"], ["nombrePlaces", "nombrePlaces"]]) {
    if (champs[champ] !== undefined && champs[champ] !== null) {
      const erreur = entierPositif(champs[champ], nom);
      if (erreur) erreurs.push(erreur);
    }
  }

  if (champs.nombrePortes !== undefined && champs.nombrePortes !== null
    && ![2, 3, 4, 5].includes(Number(champs.nombrePortes))) {
    erreurs.push("nombrePortes doit être égal à 2, 3, 4 ou 5.");
  }

  if (champs.statutCommercial !== undefined && champs.statutCommercial !== null) {
    const erreur = enumValide(champs.statutCommercial, STATUTS_COMMERCIAL, "statutCommercial");
    if (erreur) erreurs.push(erreur);
  }

  if (champs.statutApprovisionnement !== undefined && champs.statutApprovisionnement !== null) {
    const erreur = enumValide(
      champs.statutApprovisionnement,
      STATUTS_APPROVISIONNEMENT,
      "statutApprovisionnement",
    );
    if (erreur) erreurs.push(erreur);
  }

  if (champs.estMisEnAvant !== undefined
    && champs.estMisEnAvant !== null
    && typeof champs.estMisEnAvant !== "boolean") {
    erreurs.push("estMisEnAvant doit être un booléen.");
  }

  return erreurs;
}

function nettoyerChamps(champs) {
  return Object.fromEntries(
    attributsVehicule
      .filter((attribut) => champs[attribut] !== undefined)
      .map((attribut) => [
        attribut,
        typeof champs[attribut] === "string" ? champs[attribut].trim() : champs[attribut],
      ]),
  );
}

export function validerCreationVehicule(request, _response, next) {
  const erreurs = validerChamps(request.body ?? {}, { creation: true });
  if (erreurs.length > 0) return next(erreurValidation(erreurs.join(" ")));

  request.body = nettoyerChamps(request.body);
  request.body.marque = normaliserNom(request.body.marque);
  request.body.modele = normaliserNom(request.body.modele);
  return next();
}

export function validerModificationVehicule(request, _response, next) {
  const champs = request.body ?? {};
  if (Object.keys(champs).length === 0) {
    return next(erreurValidation("Au moins un champ doit être fourni pour modifier un véhicule."));
  }

  const erreurs = validerChamps(champs);
  if (erreurs.length > 0) return next(erreurValidation(erreurs.join(" ")));

  request.body = nettoyerChamps(champs);
  for (const champ of ["marque", "modele"]) {
    if (request.body[champ] !== undefined) request.body[champ] = normaliserNom(request.body[champ]);
  }
  return next();
}

export function validerFiltresVehicules(request, _response, next) {
  const filtres = request.query;
  const page = Number(filtres.page ?? 1);
  const limit = Number(filtres.limit ?? 10);
  const erreurs = [];

  const entiersFiltres = [
    ["anneeMin", 1900], ["anneeMax", 1900],
    ["kilometrageMin", 0], ["kilometrageMax", 0],
  ];
  for (const [nom, minimum] of entiersFiltres) {
    if (filtres[nom] !== undefined) {
      const valeur = Number(filtres[nom]);
      if (!Number.isInteger(valeur) || valeur < minimum) {
        erreurs.push(`${nom} doit être un entier valide.`);
      }
    }
  }

  const nombresFiltres = [["prixMin", 0], ["prixMax", 0]];
  for (const [nom, minimum] of nombresFiltres) {
    if (filtres[nom] !== undefined) {
      const valeur = Number(filtres[nom]);
      if (!Number.isFinite(valeur) || valeur < minimum) {
        erreurs.push(`${nom} doit être un nombre positif ou nul.`);
      }
    }
  }

  for (const [nom, valeurs] of [
    ["typeVehicule", TYPES_VEHICULE],
    ["typeCarburant", TYPES_CARBURANT],
    ["typeBoiteVitesse", TYPES_BOITE_VITESSE],
    ["statutCommercial", STATUTS_COMMERCIAL],
    ["statutApprovisionnement", STATUTS_APPROVISIONNEMENT],
  ]) {
    if (filtres[nom] !== undefined && !valeurs.includes(filtres[nom])) {
      erreurs.push(`${nom} contient une valeur invalide.`);
    }
  }

  const trisAutorises = ["prix", "annee", "kilometrage", "dateCreation"];
  if (filtres.tri !== undefined && !trisAutorises.includes(filtres.tri)) {
    erreurs.push("Le paramètre tri est invalide.");
  }
  if (filtres.ordre !== undefined && !["ASC", "DESC"].includes(filtres.ordre.toUpperCase())) {
    erreurs.push("Le paramètre ordre doit être ASC ou DESC.");
  }

  if (!Number.isInteger(page) || page < 1) {
    erreurs.push("Le paramètre page doit être un entier positif.");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    erreurs.push("Le paramètre limit doit être compris entre 1 et 100.");
  }

  if (erreurs.length > 0) return next(erreurValidation(erreurs.join(" ")));

  request.pagination = { page, limit };
  return next();
}
