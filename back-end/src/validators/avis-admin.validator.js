const STATUTS = new Set(["EN_ATTENTE", "APPROUVE", "REFUSE"]);
const STATUTS_MODIFIABLES = new Set(["APPROUVE", "REFUSE"]);

function erreurValidation(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function validerFiltreAvisAdmin(request, _response, next) {
  try {
    const { statut } = request.query;
    if (statut !== undefined && !STATUTS.has(statut)) {
      throw erreurValidation("Le statut demandé est invalide.");
    }

    const page = request.query.page === undefined ? 1 : Number(request.query.page);
    const limit = request.query.limit === undefined ? 20 : Number(request.query.limit);

    if (!Number.isInteger(page) || page < 1) {
      throw erreurValidation("page doit être un entier supérieur ou égal à 1.");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw erreurValidation("limit doit être un entier compris entre 1 et 100.");
    }

    request.adminAvisPagination = { page, limit };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function validerStatutAvisAdmin(request, _response, next) {
  try {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      throw erreurValidation("L'identifiant de l'avis est invalide.");
    }

    const { statut } = request.body ?? {};
    if (typeof statut !== "string" || !STATUTS_MODIFIABLES.has(statut)) {
      throw erreurValidation("Le statut doit valoir APPROUVE ou REFUSE.");
    }

    request.adminAvisId = id;
    request.body = { statut };
    return next();
  } catch (error) {
    return next(error);
  }
}
