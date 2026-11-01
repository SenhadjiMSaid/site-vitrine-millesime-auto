import { Resend } from "resend";
import { checkContactRateLimit } from "@/lib/contact-rate-limit";
import { CONTACT_DESTINATIONS, CONTACT_SUBJECTS, validateContactPayload } from "@/lib/contact-validation";

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
}

function getClientIdentifier(request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown-client";
}

function renderEmail(data) {
  const receivedAt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "long", timeZone: "Europe/Paris" }).format(new Date());
  const name = escapeHtml(data.name);
  const phone = escapeHtml(data.phone);
  const email = escapeHtml(data.email);
  const subject = escapeHtml(CONTACT_SUBJECTS[data.subject]);
  const destination = escapeHtml(CONTACT_DESTINATIONS[data.destination]);
  const message = escapeHtml(data.message).replace(/\r?\n/g, "<br>");
  const safeDate = escapeHtml(receivedAt);
  const text = `MILLÉSIME AUTO\n\nNOUVELLE DEMANDE DE DEVIS\n\nUne nouvelle demande a été envoyée depuis le site web.\n\nINFORMATIONS DU CLIENT\n\nNom complet :\n${data.name}\n\nTéléphone :\n${data.phone}\n\nEmail :\n${data.email}\n\nDÉTAILS DE LA DEMANDE\n\nObjet :\n${CONTACT_SUBJECTS[data.subject]}\n\nPays de destination :\n${CONTACT_DESTINATIONS[data.destination]}\n\nMessage :\n${data.message}\n\nDate de réception :\n${receivedAt}\n\n---\n\nCet email a été généré automatiquement depuis le formulaire de contact Millésime Auto.`;
  const html = `<div style="margin:0;background:#f8fafc;padding:24px;font-family:Arial,sans-serif;color:#0f172a"><div style="max-width:680px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden"><div style="background:#fbbf24;padding:24px 28px"><div style="color:#172554;font-size:14px;font-weight:bold;letter-spacing:2px">MILLÉSIME AUTO</div><h1 style="margin:10px 0 0;color:#172554;font-size:24px">NOUVELLE DEMANDE DE DEVIS</h1></div><div style="padding:28px"><p>Une nouvelle demande a été envoyée depuis le site web.</p><h2 style="border-bottom:3px solid #fbbf24;color:#172554;font-size:16px;padding-bottom:8px">INFORMATIONS DU CLIENT</h2><p><b>Nom complet :</b><br>${name}</p><p><b>Téléphone :</b><br>${phone}</p><p><b>Email :</b><br>${email}</p><h2 style="border-bottom:3px solid #fbbf24;color:#172554;font-size:16px;padding-bottom:8px">DÉTAILS DE LA DEMANDE</h2><p><b>Objet :</b><br>${subject}</p><p><b>Pays de destination :</b><br>${destination}</p><p><b>Message :</b><br>${message}</p><p><b>Date de réception :</b><br>${safeDate}</p></div><div style="background:#172554;color:#dbeafe;padding:18px 28px;font-size:12px">Cet email a été généré automatiquement depuis le formulaire de contact Millésime Auto.</div></div></div>`;
  return { html, text };
}

export async function POST(request) {
  const rateLimit = await checkContactRateLimit(getClientIdentifier(request));
  if (!rateLimit.limitConfigured) return Response.json({ message: "Le service de contact est temporairement indisponible." }, { status: 503 });
  if (!rateLimit.success) return Response.json({ message: "Trop de demandes envoyées. Veuillez réessayer plus tard." }, { status: 429 });

  if (!process.env.RESEND_API_KEY || !process.env.CONTACT_EMAIL || !process.env.MAIL_FROM) {
    return Response.json({ message: "Le service d’envoi d’e-mails n’est pas configuré." }, { status: 503 });
  }

  let payload;
  try { payload = await request.json(); } catch { return Response.json({ message: "Le format de la requête est invalide." }, { status: 400 }); }
  const validation = validateContactPayload(payload);
  if (validation.honeypot) return Response.json({ message: "Demande reçue." }, { status: 200 });
  if (validation.error) return Response.json({ message: validation.error }, { status: 400 });

  const { html, text } = renderEmail(validation.data);
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({ from: process.env.MAIL_FROM, to: process.env.CONTACT_EMAIL, replyTo: validation.data.email, subject: "Nouvelle demande de devis — Millésime Auto", html, text });
    if (result.error) return Response.json({ message: "L’envoi de l’e-mail a échoué." }, { status: 502 });
    return Response.json({ message: "Votre demande a été envoyée avec succès." }, { status: 200 });
  } catch { return Response.json({ message: "L’envoi de l’e-mail a échoué." }, { status: 502 }); }
}
