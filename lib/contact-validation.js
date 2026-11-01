export const CONTACT_SUBJECTS = {
  neuf: "Véhicule neuf (export)",
  occasion: "Véhicule d’occasion",
  entretien: "Entretien",
  depannage: "Dépannage",
  lavage: "Lavage",
  autre: "Autre",
};

export const CONTACT_DESTINATIONS = {
  algerie: "Algérie",
  maroc: "Maroc",
  tunisie: "Tunisie",
  libye: "Libye",
  france: "France (pas d’export)",
};

export const CONTACT_LIMITS = {
  name: 100,
  phone: 30,
  email: 254,
  message: 5000,
};

export function validateContactPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "Les données envoyées sont invalides." };
  }

  const values = Object.fromEntries(
    ["name", "phone", "email", "subject", "destination", "message", "website"].map((field) => [
      field,
      typeof payload[field] === "string" ? payload[field].trim() : payload[field],
    ]),
  );

  if (values.website) return { honeypot: true };

  for (const field of ["name", "phone", "email", "message"]) {
    if (typeof values[field] !== "string" || values[field].length === 0) {
      return { error: "Veuillez remplir tous les champs obligatoires." };
    }
    if (values[field].length > CONTACT_LIMITS[field]) {
      return { error: "Un ou plusieurs champs dépassent la longueur autorisée." };
    }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return { error: "L’adresse e-mail est invalide." };
  }

  if (!/^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(values.phone)) {
    return { error: "Le numéro de téléphone est invalide." };
  }

  if (!Object.hasOwn(CONTACT_SUBJECTS, values.subject) || !Object.hasOwn(CONTACT_DESTINATIONS, values.destination)) {
    return { error: "La sélection du formulaire est invalide." };
  }

  return { data: values };
}
