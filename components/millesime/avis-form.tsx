"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send, Star } from "lucide-react";

const fieldClass = "w-full min-h-12 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-blue-950 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 placeholder:text-slate-400";

export function AvisForm() {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) {
      setError("Veuillez choisir une note sur 5.");
      return;
    }
    const form = event.currentTarget;
    setError("");
    setSending(true);
    try {
      const payload = { ...Object.fromEntries(new FormData(form).entries()), rating };
      const response = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "L’envoi de votre avis a échoué.");
      form.reset();
      setRating(0);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 text-blue-950">
      <header className="bg-amber-400 px-5 py-5 shadow-sm">
        <div className="mx-auto max-w-5xl text-xl font-black tracking-tight sm:text-2xl">MILLESIME <span className="text-red-600">AUTO</span></div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
        <div className="lg:pt-10">
          <span className="inline-flex rounded-full bg-red-50 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">Votre expérience compte</span>
          <h1 className="mt-5 text-balance text-4xl font-black leading-tight sm:text-5xl">Un mot sur votre expérience ?</h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-600">Votre retour nous aide à améliorer notre accueil et la qualité de nos services. Quelques minutes suffisent pour nous raconter votre expérience.</p>
          <div className="mt-8 hidden rounded-2xl bg-blue-900 p-6 text-white lg:block">
            <div className="flex gap-1 text-amber-400" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="h-5 w-5 fill-current" />)}</div>
            <p className="mt-4 text-lg font-semibold">Merci de prendre le temps de partager votre avis.</p>
            <p className="mt-2 text-sm text-blue-100">L’équipe MILLESIME AUTO</p>
          </div>
        </div>

        <section className="rounded-3xl bg-white p-5 shadow-xl shadow-blue-900/10 ring-1 ring-amber-100 sm:p-8">
          {sent ? (
            <div className="flex min-h-96 flex-col items-center justify-center text-center" role="status">
              <CheckCircle2 className="h-16 w-16 text-green-600" aria-hidden="true" />
              <h2 className="mt-5 text-2xl font-black">Merci pour votre avis !</h2>
              <p className="mt-3 max-w-sm text-slate-600">Votre retour a bien été transmis à notre équipe.</p>
              <button type="button" onClick={() => setSent(false)} className="mt-8 rounded-xl bg-blue-900 px-6 py-3 font-bold text-white hover:bg-blue-800">Envoyer un autre avis</button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2 className="text-2xl font-black">Donner mon avis</h2>
              <p className="mt-1 text-sm text-slate-500">Les champs marqués * sont obligatoires.</p>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field label="Prénom *" name="firstName" autoComplete="given-name" placeholder="Votre prénom" required />
                <Field label="Nom *" name="lastName" autoComplete="family-name" placeholder="Votre nom" required />
                <Field label="Téléphone *" name="phone" type="tel" autoComplete="tel" placeholder="06 00 00 00 00" required />
                <Field label="E-mail (facultatif)" name="email" type="email" autoComplete="email" placeholder="vous@exemple.fr" />
                <Field label="Lieu *" name="location" autoComplete="address-level2" placeholder="Votre ville" required />
                <div>
                  <label htmlFor="review-type" className="mb-2 block text-sm font-bold">Type d’avis *</label>
                  <select id="review-type" name="type" required defaultValue="" className={fieldClass}>
                    <option value="" disabled>Choisir une catégorie</option>
                    <option value="achat">Achat d’un véhicule</option>
                    <option value="entretien">Entretien</option>
                    <option value="dossier">Traitement de dossier</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-sm font-bold">Votre note * <span className="font-normal text-slate-500">({rating ? `${rating}/5` : "choisissez une note"})</span></legend>
                  <div className="flex gap-2" onMouseLeave={() => setHoveredRating(0)}>
                    {Array.from({ length: 5 }, (_, i) => {
                      const value = i + 1;
                      return <button key={value} type="button" onClick={() => { setRating(value); setError(""); }} onMouseEnter={() => setHoveredRating(value)} aria-label={`${value} étoile${value > 1 ? "s" : ""} sur 5`} aria-pressed={rating === value} className="rounded-lg p-2 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"><Star className={`h-9 w-9 sm:h-10 sm:w-10 ${value <= (hoveredRating || rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} aria-hidden="true" /></button>;
                    })}
                  </div>
                </fieldset>
                <div className="sm:col-span-2">
                  <label htmlFor="review-comment" className="mb-2 block text-sm font-bold">Votre commentaire *</label>
                  <textarea id="review-comment" name="comment" required minLength={10} maxLength={2000} rows={5} className={fieldClass} placeholder="Racontez-nous votre expérience…" />
                </div>
                <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor="review-website">Site web</label><input id="review-website" name="website" tabIndex={-1} autoComplete="off" /></div>
              </div>
              {error && <p className="mt-5 text-sm font-semibold text-red-700" role="alert">{error}</p>}
              <button type="submit" disabled={sending} aria-busy={sending} className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-bold text-white shadow-md transition hover:bg-red-700 disabled:opacity-60">
                {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
                {sending ? "Envoi en cours…" : "Envoyer mon avis"}
              </button>
              <p className="mt-4 text-center text-xs text-slate-500">Votre avis est envoyé à notre équipe et n’est pas publié automatiquement.</p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({ label, name, type = "text", ...props }: { label: string; name: string; type?: string; autoComplete?: string; placeholder?: string; required?: boolean }) {
  return <div><label htmlFor={`review-${name}`} className="mb-2 block text-sm font-bold">{label}</label><input id={`review-${name}`} name={name} type={type} maxLength={name === "phone" ? 30 : 120} className={fieldClass} {...props} /></div>;
}
