import "dotenv/config";
import nodemailer from "nodemailer";

function lireBooleenEnvironnement(valeur, nom) {
  if (valeur !== "true" && valeur !== "false") {
    throw new Error(`${nom} doit valoir true ou false.`);
  }
  return valeur === "true";
}

function lireConfigurationSMTP() {
  const champsObligatoires = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASSWORD",
    "CONTACT_RECIPIENT_EMAIL",
    "CONTACT_FROM_EMAIL",
  ];
  const champsManquants = champsObligatoires.filter((nom) => !process.env[nom]);

  if (champsManquants.length > 0) {
    throw new Error(`Configuration SMTP incomplète : ${champsManquants.join(", ")}.`);
  }

  const port = Number.parseInt(process.env.SMTP_PORT, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT doit être un nombre entier compris entre 1 et 65535.");
  }

  const secure = lireBooleenEnvironnement(process.env.SMTP_SECURE ?? "false", "SMTP_SECURE");

  return {
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    recipient: process.env.CONTACT_RECIPIENT_EMAIL,
    from: process.env.CONTACT_FROM_EMAIL,
  };
}

export async function envoyerEmailContact({ nom, email, telephone, sujet, message }) {
  const configuration = lireConfigurationSMTP();
  const transporteur = nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: configuration.secure,
    auth: configuration.auth,
  });

  const telephoneAffiche = telephone || "Non renseigné";

  await transporteur.sendMail({
    from: configuration.from,
    to: configuration.recipient,
    replyTo: email,
    subject: `[Contact Millésime Auto] ${sujet}`,
    text: [
      "Nouveau message reçu depuis le formulaire de contact.",
      "",
      `Nom : ${nom}`,
      `E-mail : ${email}`,
      `Téléphone : ${telephoneAffiche}`,
      `Sujet : ${sujet}`,
      "",
      "Message :",
      message,
    ].join("\n"),
  });
}
