"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type ImageItem = { id: number; url: string; texteAlternatif?: string | null; estPrincipale: boolean };
type FormState = ReturnType<typeof getInitialForm>;
type InputOptions = { type?: string; required?: boolean; min?: string; max?: string; step?: string };

function getInitialForm() { return { marque: "", modele: "", typeVehicule: "NEUF", anneeFabrication: "", typeCarburant: "ESSENCE", typeBoiteVitesse: "MANUELLE", kilometrageKm: "0", puissanceCh: "", couleur: "", nombrePortes: "", nombrePlaces: "", prixHt: "", prixTtc: "", statutCommercial: "DISPONIBLE", statutApprovisionnement: "EN_STOCK", estMisEnAvant: false, description: "" }; }

export default function EditVehiclePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = searchParams.get("type") === "used" ? "occasions" : "neufs";
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [existingImages, setExistingImages] = useState<ImageItem[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<number[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [mainExistingId, setMainExistingId] = useState<number | null>(null);
  const [mainNewIndex, setMainNewIndex] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/auth/me`, { credentials: "include" })
      .then((response) => { setAuthorized(response.ok); if (!response.ok) router.replace("/admin"); })
      .catch(() => { setAuthorized(false); router.replace("/admin"); });
    fetch(`${API_URL}/api/vehicules/${category}/${id}`).then(async (response) => {
      if (!response.ok) throw new Error("Véhicule introuvable.");
      const { vehicule } = await response.json();
      const images = vehicule.images ?? [];
      setForm({ marque: vehicule.marque ?? "", modele: vehicule.modele ?? "", typeVehicule: category === "neufs" ? "NEUF" : "OCCASION", anneeFabrication: String(vehicule.anneeFabrication ?? ""), typeCarburant: vehicule.typeCarburant ?? "ESSENCE", typeBoiteVitesse: vehicule.typeBoiteVitesse ?? "MANUELLE", kilometrageKm: String(vehicule.kilometrageKm ?? 0), puissanceCh: String(vehicule.puissanceCh ?? ""), couleur: vehicule.couleur ?? "", nombrePortes: String(vehicule.nombrePortes ?? ""), nombrePlaces: String(vehicule.nombrePlaces ?? ""), prixHt: String(vehicule.prixHt ?? ""), prixTtc: "", statutCommercial: vehicule.statutCommercial ?? "DISPONIBLE", statutApprovisionnement: vehicule.statutApprovisionnement ?? "EN_STOCK", estMisEnAvant: Boolean(vehicule.estMisEnAvant), description: vehicule.description ?? "" });
      setExistingImages(images);
      setMainExistingId(images.find((image: ImageItem) => image.estPrincipale)?.id ?? images[0]?.id ?? null);
    }).catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Impossible de charger le véhicule."));
  }, [category, id, router]);

  useEffect(() => {
    const urls = newImages.map((image) => URL.createObjectURL(image));
    setNewPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [newImages]);

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = event.target;
    setForm((current) => current ? { ...current, [name]: type === "checkbox" ? (event.target as HTMLInputElement).checked : value } : current);
  }

  function selectNewImages(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length > 10) { setError("Vous pouvez ajouter au maximum 10 nouvelles images."); setNewImages(selected.slice(0, 10)); } else { setError(""); setNewImages(selected); }
    setMainNewIndex(null);
  }

  function removeExistingImage(imageId: number) {
    const remaining = existingImages.filter((image) => image.id !== imageId && !removedImageIds.includes(image.id));
    setRemovedImageIds((current) => [...current, imageId]);
    if (mainExistingId === imageId) setMainExistingId(remaining[0]?.id ?? null);
  }

  async function save() {
    if (!form) return;
    const remainingImages = existingImages.filter((image) => !removedImageIds.includes(image.id));
    if (remainingImages.length + newImages.length === 0) { setError("Le véhicule doit avoir au moins une image."); setConfirming(false); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch(`${API_URL}/api/vehicules/${category}/${id}`, { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, anneeFabrication: Number(form.anneeFabrication), kilometrageKm: Number(form.kilometrageKm), puissanceCh: form.puissanceCh ? Number(form.puissanceCh) : undefined, nombrePortes: form.nombrePortes ? Number(form.nombrePortes) : undefined, nombrePlaces: form.nombrePlaces ? Number(form.nombrePlaces) : undefined, prixHt: Number(form.prixHt), prixTtc: undefined }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "La modification a échoué.");
      for (const imageId of removedImageIds) {
        const imageResponse = await fetch(`${API_URL}/api/vehicules/${category}/${id}/images/${imageId}`, { method: "DELETE", credentials: "include" });
        if (!imageResponse.ok) throw new Error("Une image n’a pas pu être supprimée.");
      }
      if (mainExistingId !== null && !removedImageIds.includes(mainExistingId)) {
        const mainResponse = await fetch(`${API_URL}/api/vehicules/${category}/${id}/images/${mainExistingId}`, { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ estPrincipale: true }) });
        if (!mainResponse.ok) throw new Error("L’image principale n’a pas pu être mise à jour.");
      }
      const orderedNewImages = mainNewIndex === null ? newImages : [newImages[mainNewIndex], ...newImages.filter((_, index) => index !== mainNewIndex)];
      for (const [index, image] of orderedNewImages.entries()) {
        const imageData = new FormData();
        imageData.append("image", image);
        imageData.append("estPrincipale", String(mainNewIndex !== null && index === 0));
        imageData.append("ordreAffichage", String(remainingImages.length + index));
        const imageResponse = await fetch(`${API_URL}/api/vehicules/${category}/${id}/images`, { method: "POST", credentials: "include", body: imageData });
        if (!imageResponse.ok) { const imageResult = await imageResponse.json().catch(() => ({})); throw new Error(imageResult.message ?? "Une image n’a pas pu être ajoutée."); }
      }
      setMessage("Véhicule et images modifiés avec succès."); setConfirming(false); setRemovedImageIds([]); setNewImages([]);
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Une erreur est survenue."); setConfirming(false); } finally { setSaving(false); }
  }

  if (authorized !== true || !form) return <main className="flex min-h-screen items-center justify-center bg-slate-100"><span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-900/20 border-t-red-600" aria-label="Chargement du véhicule" /></main>;
  const isNew = form.typeVehicule === "NEUF";
  const input = (label: string, name: Exclude<keyof FormState, "estMisEnAvant">, options: InputOptions = {}) => <label className="block text-sm font-bold text-blue-900">{label}{options.required && " *"}<input name={name} value={String(form[name])} onChange={updateField} {...options} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal focus:border-red-600 focus:outline-none" /></label>;
  const visibleExistingImages = existingImages.filter((image) => !removedImageIds.includes(image.id));

  return <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><Link href="/admin" className="font-bold text-red-600 hover:underline">← Retour à l’administration</Link><div className="mt-6 rounded-2xl bg-white p-6 shadow-xl sm:p-8"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="mt-2 text-3xl font-black text-blue-900">Modifier le véhicule</h1><p className="mt-2 text-slate-600">Mettez à jour les informations et les images du véhicule.</p><form onSubmit={(event) => { event.preventDefault(); setConfirming(true); }} className="mt-8 space-y-8"><section><h2 className="text-xl font-black text-blue-900">Informations générales</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{input("Marque", "marque", { required: true })}{input("Modèle", "modele", { required: true })}<label className="block text-sm font-bold text-blue-900">Type *<select name="typeVehicule" value={form.typeVehicule} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option value="NEUF">Neuf</option><option value="OCCASION">Occasion</option></select></label>{!isNew && input("Année de fabrication", "anneeFabrication", { type: "number", min: "1900", required: true })}<label className="block text-sm font-bold text-blue-900">Carburant *<select name="typeCarburant" value={form.typeCarburant} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>ESSENCE</option><option>DIESEL</option><option>HYBRIDE</option><option>ELECTRIQUE</option><option>GPL</option><option>AUTRE</option></select></label><label className="block text-sm font-bold text-blue-900">Boîte *<select name="typeBoiteVitesse" value={form.typeBoiteVitesse} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>MANUELLE</option><option>AUTOMATIQUE</option></select></label></div></section><section><h2 className="text-xl font-black text-blue-900">Caractéristiques et prix</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{input("Kilométrage (km)", "kilometrageKm", { type: "number", min: "0", required: true })}{input("Puissance (ch)", "puissanceCh", { type: "number", min: "1" })}{input("Couleur", "couleur")}{input("Nombre de portes", "nombrePortes", { type: "number", min: "2", max: "5" })}{input("Nombre de places", "nombrePlaces", { type: "number", min: "1" })}{input("Prix HT (€)", "prixHt", { type: "number", min: "0", step: "0.01", required: true })}{!isNew && input("Prix TTC (€)", "prixTtc", { type: "number", min: "0", step: "0.01", required: true })}</div></section><section><h2 className="text-xl font-black text-blue-900">Images du véhicule</h2><p className="mt-2 text-sm text-slate-600">Choisissez l’image principale ou ajoutez de nouvelles images.</p>{visibleExistingImages.length > 0 && <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{visibleExistingImages.map((image) => <div key={image.id} className={`relative overflow-hidden rounded-lg border-2 ${mainExistingId === image.id ? "border-red-600" : "border-slate-200"}`}><img src={image.url} alt={image.texteAlternatif || "Image du véhicule"} className="aspect-square w-full object-cover" /><div className="absolute inset-x-2 bottom-2 flex gap-1"><button type="button" onClick={() => { setMainExistingId(image.id); setMainNewIndex(null); }} className={`rounded px-2 py-1 text-xs font-bold ${mainExistingId === image.id ? "bg-red-600 text-white" : "bg-white text-blue-900"}`}>{mainExistingId === image.id ? "Principale" : "Choisir"}</button><button type="button" onClick={() => removeExistingImage(image.id)} className="rounded bg-white px-2 py-1 text-xs font-bold text-red-700">Supprimer</button></div></div>)}</div>}<label className="mt-5 block text-sm font-bold text-blue-900">Ajouter des images<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectNewImages} className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 font-normal" /><span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG ou WEBP — 5 Mo maximum par image, 10 nouvelles images maximum.</span></label>{newPreviews.length > 0 && <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{newPreviews.map((preview, index) => <div key={`${preview}-${index}`} className={`relative overflow-hidden rounded-lg border-2 ${mainNewIndex === index ? "border-red-600" : "border-slate-200"}`}><img src={preview} alt={`Nouvelle image ${index + 1}`} className="aspect-square w-full object-cover" /><button type="button" onClick={() => { setMainNewIndex(index); setMainExistingId(null); }} className={`absolute bottom-2 left-2 rounded px-2 py-1 text-xs font-bold ${mainNewIndex === index ? "bg-red-600 text-white" : "bg-white text-blue-900"}`}>{mainNewIndex === index ? "Image principale" : "Choisir comme principale"}</button></div>)}</div>}</section><label className="block text-sm font-bold text-blue-900">Description<textarea name="description" value={form.description} onChange={updateField} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label><label className="flex items-center gap-3 text-sm font-bold text-blue-900"><input type="checkbox" name="estMisEnAvant" checked={form.estMisEnAvant} onChange={updateField} className="h-4 w-4" />Afficher ce véhicule sur l’accueil</label>{error && <p role="alert" className="rounded-lg bg-red-100 p-4 font-semibold text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-green-100 p-4 font-semibold text-green-700">{message}</p>}<button type="submit" className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-700">Demander la confirmation</button></form>{confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/60 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-black text-blue-900">Confirmer la modification</h2><p className="mt-3 text-slate-600">Voulez-vous enregistrer les informations et les images modifiées ?</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirming(false)} disabled={saving} className="rounded-lg bg-slate-200 px-4 py-2 font-bold text-slate-700">Annuler</button><button type="button" onClick={save} disabled={saving} className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-bold text-white disabled:opacity-60">{saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}{saving ? "Enregistrement…" : "Oui, confirmer"}</button></div></div></div>}</div></div></main>;
}
