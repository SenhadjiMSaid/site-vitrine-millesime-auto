"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent, ChangeEventHandler } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const initialForm = { marque: "", modele: "", typeVehicule: "NEUF", anneeFabrication: "", typeCarburant: "ESSENCE", typeBoiteVitesse: "MANUELLE", kilometrageKm: "0", puissanceCh: "", couleur: "", nombrePortes: "", nombrePlaces: "", prixHt: "", prixTtc: "", statutCommercial: "DISPONIBLE", statutApprovisionnement: "EN_STOCK", estMisEnAvant: false, description: "" };

type FieldProps = { label: string; name: string; value: string; onChange: ChangeEventHandler<HTMLInputElement>; type?: string; required?: boolean; min?: string; max?: string; step?: string };

function Field({ label, name, value, onChange, type = "text", required = false, min, max, step }: FieldProps) {
  return <label className="block text-sm font-bold text-blue-900">{label}{required && " *"}<input name={name} value={value} onChange={onChange} type={type} required={required} min={min} max={max} step={step} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100" /></label>;
}

export default function AddVehiclePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [form, setForm] = useState(() => ({ ...initialForm, typeVehicule: searchParams.get("type") === "used" ? "OCCASION" : "NEUF" }));
  const [images, setImages] = useState<File[]>([]);
  const [mainImageIndex, setMainImageIndex] = useState(0);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isNew = form.typeVehicule === "NEUF";

  useEffect(() => {
    fetch(`${API_URL}/api/auth/me`, { credentials: "include" })
      .then((response) => { setAuthorized(response.ok); if (!response.ok) router.replace("/admin"); })
      .catch(() => { setAuthorized(false); router.replace("/admin"); });
  }, [router]);

  useEffect(() => {
    const urls = images.map((image) => URL.createObjectURL(image));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? (event.target as HTMLInputElement).checked : value }));
  }

  function selectImages(event: ChangeEvent<HTMLInputElement>) {
    const selectedImages = Array.from(event.target.files ?? []);
    if (selectedImages.length === 0) return;
    if (selectedImages.length > 10) {
      setError("Vous pouvez ajouter au maximum 10 images.");
      setImages(selectedImages.slice(0, 10));
      setMainImageIndex(0);
      return;
    }
    setError("");
    setImages(selectedImages);
    setMainImageIndex(0);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError("");
    try {
      if (images.length === 0) throw new Error("Veuillez sélectionner au moins une image du véhicule.");
      const formData = new FormData();
      const fields = { marque: form.marque, modele: form.modele, anneeFabrication: isNew ? String(new Date().getFullYear()) : form.anneeFabrication, typeCarburant: form.typeCarburant, typeBoiteVitesse: form.typeBoiteVitesse, kilometrageKm: form.kilometrageKm, puissanceCh: form.puissanceCh, couleur: form.couleur, nombrePortes: form.nombrePortes, nombrePlaces: form.nombrePlaces, prixHt: form.prixHt, statutCommercial: form.statutCommercial, statutApprovisionnement: form.statutApprovisionnement, estMisEnAvant: String(form.estMisEnAvant), description: form.description };
      Object.entries(fields).forEach(([name, value]) => { if (value !== "") formData.append(name, value); });
      const orderedImages = [images[mainImageIndex], ...images.filter((_, index) => index !== mainImageIndex)];
      orderedImages.forEach((image) => formData.append("images", image));
      const response = await fetch(`${API_URL}/api/vehicules/${isNew ? "neufs" : "occasions"}`, { method: "POST", credentials: "include", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "La création du véhicule a échoué.");
      router.push("/admin");
    } catch (submissionError) { setError(submissionError instanceof Error ? submissionError.message : "Une erreur est survenue."); } finally { setSubmitting(false); }
  }

  if (authorized !== true) return <main className="flex min-h-screen items-center justify-center bg-slate-100"><span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-900/20 border-t-red-600" aria-label="Vérification de la session" /></main>;

  return <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><Link href="/admin" className="font-bold text-red-600 hover:underline">← Retour à l’administration</Link><div className="mt-6 rounded-2xl bg-white p-6 shadow-xl sm:p-8"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="mt-2 text-3xl font-black text-blue-900">Ajouter un véhicule</h1><p className="mt-2 text-slate-600">Remplissez les informations et ajoutez jusqu&apos;à 10 photos.</p><form onSubmit={submit} className="mt-8 space-y-8"><section><h2 className="text-xl font-black text-blue-900">Informations générales</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Marque" name="marque" value={form.marque} onChange={updateField} required /><Field label="Modèle" name="modele" value={form.modele} onChange={updateField} required /><label className="block text-sm font-bold text-blue-900">Type *<select name="typeVehicule" value={form.typeVehicule} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option value="NEUF">Neuf</option><option value="OCCASION">Occasion</option></select></label>{!isNew && <Field label="Année de fabrication" name="anneeFabrication" value={form.anneeFabrication} onChange={updateField} type="number" min="1900" required />}<label className="block text-sm font-bold text-blue-900">Carburant *<select name="typeCarburant" value={form.typeCarburant} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>ESSENCE</option><option>DIESEL</option><option>HYBRIDE</option><option>ELECTRIQUE</option><option>GPL</option><option>AUTRE</option></select></label><label className="block text-sm font-bold text-blue-900">Boîte de vitesse *<select name="typeBoiteVitesse" value={form.typeBoiteVitesse} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>MANUELLE</option><option>AUTOMATIQUE</option></select></label></div></section><section><h2 className="text-xl font-black text-blue-900">Caractéristiques et prix</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Kilométrage (km)" name="kilometrageKm" value={form.kilometrageKm} onChange={updateField} type="number" min="0" required /><Field label="Puissance (ch)" name="puissanceCh" value={form.puissanceCh} onChange={updateField} type="number" min="1" /><Field label="Couleur" name="couleur" value={form.couleur} onChange={updateField} /><Field label="Nombre de portes" name="nombrePortes" value={form.nombrePortes} onChange={updateField} type="number" min="2" max="5" /><Field label="Nombre de places" name="nombrePlaces" value={form.nombrePlaces} onChange={updateField} type="number" min="1" /><Field label="Prix HT (€)" name="prixHt" value={form.prixHt} onChange={updateField} type="number" min="0" step="0.01" required />{!isNew && <Field label="Prix TTC (€)" name="prixTtc" value={form.prixTtc} onChange={updateField} type="number" min="0" step="0.01" required />}<label className="block text-sm font-bold text-blue-900">Statut commercial<select name="statutCommercial" value={form.statutCommercial} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>DISPONIBLE</option><option>RESERVE</option><option>VENDU</option></select></label><label className="block text-sm font-bold text-blue-900">Approvisionnement<select name="statutApprovisionnement" value={form.statutApprovisionnement} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>EN_STOCK</option><option>SUR_COMMANDE</option></select></label></div></section><section><h2 className="text-xl font-black text-blue-900">Description et images</h2><div className="mt-4 grid gap-4"><label className="block text-sm font-bold text-blue-900">Description<textarea name="description" value={form.description} onChange={updateField} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" placeholder="Décrivez l’état, les équipements et les points forts du véhicule." /></label><label className="block text-sm font-bold text-blue-900">Photos du véhicule *<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectImages} required className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 font-normal" /><span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG ou WEBP — 5 Mo maximum par image, 10 images maximum.</span></label>{previews.length > 0 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{previews.map((preview, index) => <div key={`${preview}-${index}`} className={`relative overflow-hidden rounded-lg border-2 ${mainImageIndex === index ? "border-red-600" : "border-slate-200"}`}><img src={preview} alt={`Aperçu ${index + 1}`} className="aspect-square w-full object-cover" /><button type="button" onClick={() => setMainImageIndex(index)} className={`absolute bottom-2 left-2 rounded px-2 py-1 text-xs font-bold ${mainImageIndex === index ? "bg-red-600 text-white" : "bg-white text-blue-900"}`}>{mainImageIndex === index ? "Image principale" : "Choisir comme principale"}</button></div>)}</div>}</div></section><label className="flex items-center gap-3 text-sm font-bold text-blue-900"><input type="checkbox" name="estMisEnAvant" checked={form.estMisEnAvant} onChange={updateField} className="h-4 w-4" />Afficher ce véhicule sur l’accueil</label>{error && <p role="alert" className="rounded-lg bg-red-100 p-4 font-semibold text-red-700">{error}</p>}<button type="submit" disabled={submitting} className="inline-flex min-w-56 items-center justify-center gap-3 rounded-lg bg-red-600 px-6 py-3 font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70">{submitting && <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}{submitting ? "Création en cours…" : "Confirmer l’ajout"}</button></form></div></div></main>;
}
