function erreurValidation(message) {
  const erreur = new Error(message);
  erreur.status = 400;
  return erreur;
}

export function validerConnexion(request, _response, next) {
  const body = request.body ?? {};
  const identifiant = typeof body.identifiant === "string" ? body.identifiant.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!identifiant || identifiant.length > 254) {
    return next(erreurValidation("L'identifiant est obligatoire et invalide."));
  }

  if (!password || password.length > 1024) {
    return next(erreurValidation("Le mot de passe est obligatoire et invalide."));
  }

  request.authCredentials = { identifiant, password };
  return next();
}
