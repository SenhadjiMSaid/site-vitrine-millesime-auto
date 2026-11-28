import { envoyerEmailContact } from "../config/mailer.js";

export async function envoyerMessageContact(request, response) {
  try {
    await envoyerEmailContact(request.body);

    return response.status(200).json({
      message: "Votre message a été envoyé avec succès.",
    });
  } catch (error) {
    // Les détails SMTP sont conservés dans les logs serveur uniquement.
    console.error("[contact] Échec de l'envoi du message.", error);
    return response.status(503).json({
      message: "Le message ne peut pas être envoyé pour le moment. Veuillez réessayer plus tard.",
    });
  }
}
