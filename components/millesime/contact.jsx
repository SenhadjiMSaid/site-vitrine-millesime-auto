"use client";

import { useState } from "react";
import { CircleCheck, Clock, Loader2, Mail, MapPin, Music2, Phone, Send } from "lucide-react";
import { GARAGE, OPENING_HOURS } from "./data";

const MAP_SRC = `https://www.google.com/maps?q=${encodeURIComponent(
  `${GARAGE.address}, ${GARAGE.city}`,
)}&output=embed`;

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-amber-400";

function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submitContact(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const phone = new FormData(form).get("phone");
    if (typeof phone !== "string" || !/^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(phone.trim())) {
      setError("Veuillez saisir un numéro de téléphone valide.");
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message);
      form.reset();
      setSent(true);
    } catch (submissionError) {
      setError(submissionError instanceof Error && submissionError.message ? submissionError.message : "Une erreur est survenue lors de l'envoi de votre demande. Veuillez réessayer.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl bg-white p-10 text-center shadow-lg" role="status">
        <CircleCheck className="h-14 w-14 text-green-600" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-extrabold text-blue-900">Merci pour votre demande !</h3>
        <p className="mt-2 text-slate-600">Votre demande a été envoyée avec succès ! Notre équipe vous contactera dans les meilleurs délais.</p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-6 rounded-md bg-blue-900 px-5 py-2.5 font-bold text-white hover:bg-blue-800"
        >
          Envoyer une autre demande
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submitContact}
      className="rounded-xl bg-white p-6 shadow-lg sm:p-8"
    >
      <h3 className="text-2xl font-extrabold text-blue-900">Demande de devis / contact</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-blue-900">Nom complet</label>
          <input id="name" name="name" required autoComplete="name" className={inputClass} placeholder="Votre nom" />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-blue-900">Téléphone</label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" className={inputClass} placeholder="06 00 00 00 00" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-blue-900">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} placeholder="vous@exemple.com" />
        </div>
        <div>
          <label htmlFor="subject" className="mb-1.5 block text-sm font-semibold text-blue-900">Objet</label>
          <select id="subject" name="subject" className={inputClass} defaultValue="neuf">
            <option value="neuf">Véhicule neuf (export)</option>
            <option value="occasion">Véhicule d&apos;occasion</option>
            <option value="entretien">Entretien</option>
            <option value="depannage">Dépannage</option>
            <option value="lavage">Lavage</option>
            <option value="autre">Autre</option>
          </select>
        </div>
        <div>
          <label htmlFor="destination" className="mb-1.5 block text-sm font-semibold text-blue-900">Pays de destination</label>
          <select id="destination" name="destination" className={inputClass} defaultValue="algerie">
            <option value="algerie">Algérie</option>
            <option value="maroc">Maroc</option>
            <option value="tunisie">Tunisie</option>
            <option value="libye">Libye</option>
            <option value="france">France (pas d&apos;export)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="message" className="mb-1.5 block text-sm font-semibold text-blue-900">Message</label>
          <textarea
            id="message"
            name="message"
            rows={4}
            required
            className={inputClass}
            placeholder="Modèle souhaité, budget, questions..."
          />
        </div>
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      {error && <p className="mt-4 text-sm font-semibold text-red-700" role="alert" aria-live="polite">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-6 py-3.5 font-bold text-white shadow transition-colors hover:bg-red-700 sm:w-auto"
      >
        {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
        {sending ? "Envoi en cours…" : "Envoyer ma demande"}
      </button>
    </form>
  );
}

function InfoRow({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <h3 className="font-bold text-amber-400">{title}</h3>
        <div className="mt-0.5 text-white">{children}</div>
      </div>
    </div>
  );
}

export function Contact() {
  return (
    <section id="contact" className="scroll-mt-20 bg-amber-400 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-red-600">Parlons de votre projet</p>
          <h2 className="mt-2 text-balance text-3xl font-black text-blue-900 sm:text-4xl">Contact & Horaires</h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ContactForm />
          </div>

          <div className="flex flex-col gap-6 rounded-xl bg-blue-900 p-6 shadow-lg sm:p-8 lg:col-span-2">
            <InfoRow icon={MapPin} title="Adresse">
              <address className="not-italic">
                {GARAGE.address}
                <br />
                {GARAGE.city}
              </address>
            </InfoRow>
            <InfoRow icon={Phone} title="Contacts">
              <div className="space-y-2">
                {GARAGE.contacts.map(({ name, role, phone, phoneHref }) => (
                  <div key={phone}>
                    <p className="font-semibold">{name} <span className="font-normal text-blue-200">· {role}</span></p>
                    <a href={phoneHref} className="text-lg font-bold hover:underline">{phone}</a>
                  </div>
                ))}
              </div>
            </InfoRow>
            <InfoRow icon={Mail} title="Email">
              <a href={`mailto:${GARAGE.email}`} className="break-all hover:underline">{GARAGE.email}</a>
            </InfoRow>
            <InfoRow icon={Music2} title="TikTok">
              <a
                href={GARAGE.tiktok}
                target="_blank"
                rel="noreferrer"
                className="font-semibold hover:underline"
              >
                @millesime.auto
              </a>
            </InfoRow>
            <InfoRow icon={Clock} title="Horaires d'ouverture">
              <dl className="mt-1 space-y-1.5 text-sm">
                {OPENING_HOURS.map(({ day, hours }) => (
                  <div key={day} className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="font-semibold">{day}</dt>
                    <dd className={hours === "Fermé" ? "text-red-300" : "text-blue-100"}>{hours}</dd>
                  </div>
                ))}
              </dl>
            </InfoRow>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border-4 border-blue-900 shadow-lg">
          <iframe
            title="Plan d'accès – MILLESIME AUTO, Mulhouse"
            src={MAP_SRC}
            className="h-80 w-full md:h-96"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
