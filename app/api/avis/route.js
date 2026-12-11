import { Resend } from "resend";
import { checkContactRateLimit } from "@/lib/contact-rate-limit";

const REVIEW_TYPES = {
  achat: "Achat d’un véhicule",
  entretien: "Entretien",
  dossier: "Traitement de dossier",
  autre: "Autre",
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function requiredText(value, maxLength) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength ? value.trim() : null;
}

export async function POST(request) {
  const identifier = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "unknown-client";
  const limit = await checkContactRateLimit(identifier);
  if (!limit.limitConfigured) return Response.json({ message: "Le service est temporairement indisponible." }, { status: 503 });
  if (!limit.success) return Response.json({ message: "Trop de demandes envoyées. Réessayez plus tard." }, { status: 429 });

  let payload;
  try { payload = await request.json(); } catch { return Response.json({ message: "Requête invalide." }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return Response.json({ message: "Requête invalide." }, { status: 400 });
  if (payload.website) return Response.json({ message: "Avis reçu." });

  const firstName = requiredText(payload.firstName, 120);
  const lastName = requiredText(payload.lastName, 120);
  const phone = requiredText(payload.phone, 30);
  const location = requiredText(payload.location, 120);
  const comment = requiredText(payload.comment, 2000);
  const email = payload.email === "" || payload.email == null ? "" : requiredText(payload.email, 254);
  const rating = Number(payload.rating);
  if (!firstName || !lastName || !phone || !location || !comment || comment.length < 10
    || !/^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(phone)
    || email === null || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    || !Object.hasOwn(REVIEW_TYPES, payload.type) || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ message: "Veuillez vérifier les informations saisies." }, { status: 400 });
  }
  if (!process.env.RESEND_API_KEY || !process.env.CONTACT_EMAIL || !process.env.MAIL_FROM) {
    return Response.json({ message: "Le service d’envoi n’est pas configuré." }, { status: 503 });
  }

  const details = [
    ["Prénom", firstName], ["Nom", lastName], ["Téléphone", phone],
    ["E-mail", email || "Non renseigné"], ["Lieu", location],
    ["Type d’avis", REVIEW_TYPES[payload.type]], ["Note", `${rating}/5`],
    ["Commentaire", comment],
  ];
  const text = details.map(([label, value]) => `${label} : ${value}`).join("\n\n");
  const html = `<h1>Nouvel avis client</h1>${details.map(([label, value]) => `<p><strong>${escapeHtml(label)} :</strong><br>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`).join("")}`;

  try {
    const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.MAIL_FROM,
      to: process.env.CONTACT_EMAIL,
      ...(email ? { replyTo: email } : {}),
      subject: `Nouvel avis client (${rating}/5) — MILLESIME AUTO`,
      html,
      text,
    });
    if (result.error) throw result.error;
    return Response.json({ message: "Votre avis a été envoyé." });
  } catch {
    return Response.json({ message: "L’envoi de l’avis a échoué. Veuillez réessayer." }, { status: 502 });
  }
}
