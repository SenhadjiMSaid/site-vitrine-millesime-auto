const LIMITES = {
  nom: 100,
  prenom: 100,
  telephone: 30,
  email: 254,
  lieu: 150,
  typeAvis: 30,
  commentaire: 5000,
};

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function chaineNettoyee(valeur, nom, longueurMax, obligatoire = true) {
  if (valeur === undefined || valeur === null) {
    if (!obligatoire) return undefined;
    throw erreurValidation(`${nom} est obligatoire.`);
  }

  if (typeof valeur !== "string") {
    throw erreurValidation(`${nom} doit être une chaîne de caractères.`);
  }

  const resultat = valeur.trim();
  if (resultat.length === 0) {
    throw erreurValidation(`${nom} est obligatoire.`);
  }
  if (resultat.length > longueurMax) {
    throw erreurValidation(`${nom} ne doit pas dépasser ${longueurMax} caractères.`);
  }

  return resultat;
}

function noteValide(valeur) {
  if ((typeof valeur !== "number" && typeof valeur !== "string") || valeur === "") {
    throw erreurValidation("La note doit être un nombre compris entre 1 et 5.");
  }

  const note = Number(valeur);
  if (!Number.isFinite(note) || note < 1 || note > 5 || !Number.isInteger(note * 2)) {
    throw erreurValidation("La note doit être comprise entre 1 et 5 et être un multiple de 0,5.");
  }

  return note;
}

export function validerAvis(request, _response, next) {
  try {
    const body = request.body ?? {};
    const nom = chaineNettoyee(body.nom, "Le nom", LIMITES.nom);
    const prenom = chaineNettoyee(body.prenom, "Le prénom", LIMITES.prenom);
    const telephone = chaineNettoyee(body.telephone, "Le téléphone", LIMITES.telephone);
    const email = body.email === "" ? undefined : chaineNettoyee(body.email, "L'adresse e-mail", LIMITES.email, false);
    const lieu = chaineNettoyee(body.lieu, "Le lieu", LIMITES.lieu);
    const commentaire = chaineNettoyee(
      body.commentaire,
      "Le commentaire",
      LIMITES.commentaire,
      false,
    );
    const typeAvis = body.typeAvis == null ? undefined : chaineNettoyee(body.typeAvis, "Le type d'avis", LIMITES.typeAvis);
    if (typeAvis !== undefined && !["achat", "entretien", "dossier", "autre"].includes(typeAvis)) {
      throw erreurValidation("Le type d'avis est invalide.");
    }

    if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw erreurValidation("L'adresse e-mail est invalide.");
    }

    if (body.statut !== undefined) {
      throw erreurValidation("Le statut est défini par le serveur.");
    }

    if (body.website !== undefined && body.website !== null) {
      if (typeof body.website !== "string" || body.website.trim() !== "") {
        throw erreurValidation("La requête est invalide.");
      }
    }

    const note = body.note === undefined || body.note === null
      ? undefined
      : noteValide(body.note);

    if (commentaire === undefined && note === undefined) {
      throw erreurValidation("Un commentaire ou une note est obligatoire.");
    }

    request.body = { nom, prenom, telephone, email, lieu, typeAvis, commentaire, note };

    return next();
  } catch (error) {
    return next(error);
  }
}
