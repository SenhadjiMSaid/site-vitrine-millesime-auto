"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent, ChangeEventHandler } from "react";
import { ADMIN_SESSION_KEY } from "@/lib/admin-auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const initialForm = { reference: "", marque: "", modele: "", typeVehicule: "NEUF", anneeFabrication: "", typeCarburant: "ESSENCE", typeBoiteVitesse: "MANUELLE", kilometrageKm: "0", puissanceCh: "", couleur: "", nombrePortes: "", nombrePlaces: "", prixHt: "", prixTtc: "", statutCommercial: "DISPONIBLE", statutApprovisionnement: "EN_STOCK", estMisEnAvant: false, description: "" };

type FieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  type?: string;
  required?: boolean;
  min?: string;
  max?: string;
  step?: string;
};

function Field({ label, name, value, onChange, type = "text", required = false, min, max, step }: FieldProps) {
  return <label className="block text-sm font-bold text-blue-900">{label}{required && " *"}<input name={name} value={value} onChange={onChange} type={type} required={required} min={min} max={max} step={step} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100" /></label>;
}

export default function AddVehiclePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [form, setForm] = useState(() => ({ ...initialForm, typeVehicule: searchParams.get("type") === "used" ? "OCCASION" : "NEUF" }));
  const [image, setImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isNew = form.typeVehicule === "NEUF";

  useEffect(() => {
    const isAuthenticated = window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "active";
    setAuthorized(isAuthenticated);
    if (!isAuthenticated) router.replace("/admin");
  }, [router]);

  if (authorized !== true) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-100"><span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-900/20 border-t-red-600" aria-label="Vérification de la session" /></main>;
  }

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? (event.target as HTMLInputElement).checked : value }));
  }

  function numberOrUndefined(value: string) { return value === "" ? undefined : Number(value); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError("");
    try {
      if (!image) throw new Error("Veuillez sélectionner une image du véhicule.");
      const vehicleResponse = await fetch(`${API_URL}/api/vehicules`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        reference: form.reference, marque: form.marque, modele: form.modele, typeVehicule: form.typeVehicule,
        anneeFabrication: isNew ? new Date().getFullYear() : Number(form.anneeFabrication),
        typeCarburant: form.typeCarburant, typeBoiteVitesse: form.typeBoiteVitesse, kilometrageKm: numberOrUndefined(form.kilometrageKm), puissanceCh: numberOrUndefined(form.puissanceCh), couleur: form.couleur || undefined, nombrePortes: numberOrUndefined(form.nombrePortes), nombrePlaces: numberOrUndefined(form.nombrePlaces), prixHt: Number(form.prixHt), prixTtc: isNew ? undefined : Number(form.prixTtc), statutCommercial: form.statutCommercial, statutApprovisionnement: form.statutApprovisionnement, estMisEnAvant: form.estMisEnAvant, description: form.description || undefined,
      }) });
      const vehicleData = await vehicleResponse.json();
      if (!vehicleResponse.ok) throw new Error(vehicleData.message ?? "La création du véhicule a échoué.");
      const imageData = new FormData(); imageData.append("image", image); imageData.append("estPrincipale", "true");
      const imageResponse = await fetch(`${API_URL}/api/vehicules/${vehicleData.vehicule.id}/images`, { method: "POST", body: imageData });
      const uploadedImage = await imageResponse.json();
      if (!imageResponse.ok) throw new Error(uploadedImage.message ?? "Le véhicule a été créé, mais l’image n’a pas pu être envoyée.");
      router.push("/admin");
    } catch (submissionError) { setError(submissionError instanceof Error ? submissionError.message : "Une erreur est survenue."); } finally { setSubmitting(false); }
  }

  return <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><Link href="/admin" className="font-bold text-red-600 hover:underline">← Retour à l’administration</Link><div className="mt-6 rounded-2xl bg-white p-6 shadow-xl sm:p-8"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="mt-2 text-3xl font-black text-blue-900">Ajouter un véhicule</h1><p className="mt-2 text-slate-600">Remplissez les informations puis ajoutez la photo principale.</p>
    <form onSubmit={submit} className="mt-8 space-y-8">
      <section><h2 className="text-xl font-black text-blue-900">Informations générales</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Référence" name="reference" value={form.reference} onChange={updateField} required /><Field label="Marque" name="marque" value={form.marque} onChange={updateField} required /><Field label="Modèle" name="modele" value={form.modele} onChange={updateField} required /><label className="block text-sm font-bold text-blue-900">Type *<select name="typeVehicule" value={form.typeVehicule} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option value="NEUF">Neuf</option><option value="OCCASION">Occasion</option></select></label>{!isNew && <Field label="Année de fabrication" name="anneeFabrication" value={form.anneeFabrication} onChange={updateField} type="number" min="1900" required />}<label className="block text-sm font-bold text-blue-900">Carburant *<select name="typeCarburant" value={form.typeCarburant} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>ESSENCE</option><option>DIESEL</option><option>HYBRIDE</option><option>ELECTRIQUE</option><option>GPL</option><option>AUTRE</option></select></label><label className="block text-sm font-bold text-blue-900">Boîte de vitesse *<select name="typeBoiteVitesse" value={form.typeBoiteVitesse} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>MANUELLE</option><option>AUTOMATIQUE</option></select></label></div></section>
      <section><h2 className="text-xl font-black text-blue-900">Caractéristiques et prix</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Kilométrage (km)" name="kilometrageKm" value={form.kilometrageKm} onChange={updateField} type="number" min="0" required /><Field label="Puissance (ch)" name="puissanceCh" value={form.puissanceCh} onChange={updateField} type="number" min="1" /><Field label="Couleur" name="couleur" value={form.couleur} onChange={updateField} /><Field label="Nombre de portes" name="nombrePortes" value={form.nombrePortes} onChange={updateField} type="number" min="2" max="5" /><Field label="Nombre de places" name="nombrePlaces" value={form.nombrePlaces} onChange={updateField} type="number" min="1" /><Field label="Prix HT (€)" name="prixHt" value={form.prixHt} onChange={updateField} type="number" min="0" step="0.01" required />{!isNew && <Field label="Prix TTC (€)" name="prixTtc" value={form.prixTtc} onChange={updateField} type="number" min="0" step="0.01" required />}<label className="block text-sm font-bold text-blue-900">Statut commercial<select name="statutCommercial" value={form.statutCommercial} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>DISPONIBLE</option><option>RESERVE</option><option>VENDU</option></select></label><label className="block text-sm font-bold text-blue-900">Approvisionnement<select name="statutApprovisionnement" value={form.statutApprovisionnement} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>EN_STOCK</option><option>SUR_COMMANDE</option></select></label></div></section>
      <section><h2 className="text-xl font-black text-blue-900">Description et image</h2><div className="mt-4 grid gap-4"><label className="block text-sm font-bold text-blue-900">Description<textarea name="description" value={form.description} onChange={updateField} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" placeholder="Décrivez l’état, les équipements et les points forts du véhicule." /></label><label className="block text-sm font-bold text-blue-900">Image principale *<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} required className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 font-normal" /><span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG ou WEBP — 5 Mo maximum.</span></label><label className="flex items-center gap-3 text-sm font-bold text-blue-900"><input type="checkbox" name="estMisEnAvant" checked={form.estMisEnAvant} onChange={updateField} className="h-4 w-4" />Afficher ce véhicule sur l’accueil</label></div></section>
      {error && <p role="alert" className="rounded-lg bg-red-100 p-4 font-semibold text-red-700">{error}</p>}<button type="submit" disabled={submitting} className="inline-flex min-w-56 items-center justify-center gap-3 rounded-lg bg-red-600 px-6 py-3 font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70">{submitting && <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}{submitting ? "Création en cours…" : "Confirmer l’ajout"}</button>
    </form></div></div></main>;
}
