const LIMITES = {
  nom: 100,
  email: 254,
  telephone: 30,
  sujet: 150,
  message: 5000,
};

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function chaineNettoyee(valeur, nom, longueurMax, obligatoire = true) {
  if (valeur === undefined || valeur === null) {
    return obligatoire ? `${nom} est obligatoire.` : undefined;
  }

  if (typeof valeur !== "string") {
    throw erreurValidation(`${nom} doit être une chaîne de caractères.`);
  }

  const resultat = valeur.trim();
  if (obligatoire && resultat.length === 0) {
    throw erreurValidation(`${nom} est obligatoire.`);
  }
  if (resultat.length > longueurMax) {
    throw erreurValidation(`${nom} ne doit pas dépasser ${longueurMax} caractères.`);
  }

  return resultat;
}

export function validerContact(request, _response, next) {
  try {
    const body = request.body ?? {};
    const nom = chaineNettoyee(body.nom, "Le nom", LIMITES.nom);
    const email = chaineNettoyee(body.email, "L'adresse e-mail", LIMITES.email);
    const telephone = chaineNettoyee(body.telephone, "Le téléphone", LIMITES.telephone, false);
    const sujet = chaineNettoyee(body.sujet, "Le sujet", LIMITES.sujet);
    const message = chaineNettoyee(body.message, "Le message", LIMITES.message);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw erreurValidation("L'adresse e-mail est invalide.");
    }

    // Ce champ n'est pas affiché dans le formulaire. Une valeur indique
    // généralement qu'un robot a rempli automatiquement le formulaire.
    if (body.website !== undefined && body.website !== null) {
      if (typeof body.website !== "string") {
        throw erreurValidation("La requête est invalide.");
      }
      if (body.website.trim() !== "") {
        throw erreurValidation("La requête est invalide.");
      }
    }

    request.body = { nom, email, telephone, sujet, message };
    return next();
  } catch (error) {
    return next(error);
  }
}
