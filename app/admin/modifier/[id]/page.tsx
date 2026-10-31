"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { NEW_VEHICLES, USED_VEHICLES } from "@/components/millesime/data";
import { ADMIN_SESSION_KEY } from "@/lib/admin-auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const allVehicles = [...NEW_VEHICLES, ...USED_VEHICLES];
type DemoVehicle = (typeof NEW_VEHICLES)[number];
type FormState = ReturnType<typeof getInitialForm>;
type InputOptions = { type?: string; required?: boolean; min?: string; max?: string; step?: string };

function getInitialForm(vehicle: DemoVehicle) {
  return { reference: String(vehicle.id).toUpperCase(), marque: vehicle.name.split(" ")[0], modele: vehicle.name, typeVehicule: vehicle.id.startsWith("n") ? "NEUF" : "OCCASION", anneeFabrication: String(vehicle.year ?? new Date().getFullYear()), typeCarburant: vehicle.fuel.toUpperCase(), typeBoiteVitesse: vehicle.gearbox.toUpperCase(), kilometrageKm: String(vehicle.km ?? 0), puissanceCh: "", couleur: "", nombrePortes: "", nombrePlaces: "", prixHt: String(vehicle.priceHT), prixTtc: vehicle.id.startsWith("n") ? "" : String(Math.round(vehicle.priceHT * 1.2)), statutCommercial: "DISPONIBLE", statutApprovisionnement: "EN_STOCK", estMisEnAvant: false, description: "" };
}

export default function EditVehiclePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const source = allVehicles.find((vehicle) => String(vehicle.id) === id);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [form, setForm] = useState(() => source ? getInitialForm(source) : null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (window.sessionStorage.getItem(ADMIN_SESSION_KEY) !== "active") { router.replace("/admin"); return; }
    setAuthorized(true);
    if (!/^\d+$/.test(id)) return;
    fetch(`${API_URL}/api/vehicules/${id}`).then(async (response) => {
      if (!response.ok) throw new Error("Véhicule introuvable.");
      const { vehicule } = await response.json();
      setForm({ reference: vehicule.reference ?? "", marque: vehicule.marque ?? "", modele: vehicule.modele ?? "", typeVehicule: vehicule.typeVehicule ?? "NEUF", anneeFabrication: String(vehicule.anneeFabrication ?? ""), typeCarburant: vehicule.typeCarburant ?? "ESSENCE", typeBoiteVitesse: vehicule.typeBoiteVitesse ?? "MANUELLE", kilometrageKm: String(vehicule.kilometrageKm ?? 0), puissanceCh: String(vehicule.puissanceCh ?? ""), couleur: vehicule.couleur ?? "", nombrePortes: String(vehicule.nombrePortes ?? ""), nombrePlaces: String(vehicule.nombrePlaces ?? ""), prixHt: String(vehicule.prixHt ?? ""), prixTtc: String(vehicule.prixTtc ?? ""), statutCommercial: vehicule.statutCommercial ?? "DISPONIBLE", statutApprovisionnement: vehicule.statutApprovisionnement ?? "EN_STOCK", estMisEnAvant: Boolean(vehicule.estMisEnAvant), description: vehicule.description ?? "" });
    }).catch((requestError) => setError(requestError.message));
  }, [id, router]);

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = event.target;
    setForm((current) => current ? { ...current, [name]: type === "checkbox" ? (event.target as HTMLInputElement).checked : value } : current);
  }

  async function save() {
    if (!form) return;
    setSaving(true); setError("");
    try {
      if (!/^\d+$/.test(id)) {
        window.sessionStorage.setItem(`admin-edited-vehicle-${id}`, JSON.stringify(form));
        setMessage("Modification enregistrée dans l’aperçu."); setConfirming(false); return;
      }
      const response = await fetch(`${API_URL}/api/vehicules/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, anneeFabrication: Number(form.anneeFabrication), kilometrageKm: Number(form.kilometrageKm), puissanceCh: form.puissanceCh ? Number(form.puissanceCh) : undefined, nombrePortes: form.nombrePortes ? Number(form.nombrePortes) : undefined, nombrePlaces: form.nombrePlaces ? Number(form.nombrePlaces) : undefined, prixHt: Number(form.prixHt), prixTtc: form.prixTtc ? Number(form.prixTtc) : undefined }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "La modification a échoué.");
      setMessage("Véhicule modifié avec succès."); setConfirming(false);
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Une erreur est survenue."); setConfirming(false); } finally { setSaving(false); }
  }

  if (authorized !== true || !form) return <main className="flex min-h-screen items-center justify-center bg-slate-100"><span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-900/20 border-t-red-600" aria-label="Chargement du véhicule" /></main>;
  const isNew = form.typeVehicule === "NEUF";
  const input = (label: string, name: Exclude<keyof FormState, "estMisEnAvant">, options: InputOptions = {}) => <label className="block text-sm font-bold text-blue-900">{label}{options.required && " *"}<input name={name} value={String(form[name])} onChange={updateField} {...options} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal focus:border-red-600 focus:outline-none" /></label>;

  return <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><Link href="/admin" className="font-bold text-red-600 hover:underline">← Retour à l’administration</Link><div className="mt-6 rounded-2xl bg-white p-6 shadow-xl sm:p-8"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="mt-2 text-3xl font-black text-blue-900">Modifier le véhicule</h1><p className="mt-2 text-slate-600">Le formulaire est prérempli. Confirmez avant d’enregistrer.</p>
    <form onSubmit={(event) => { event.preventDefault(); setConfirming(true); }} className="mt-8 space-y-8"><section><h2 className="text-xl font-black text-blue-900">Informations générales</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{input("Référence", "reference", { required: true })}{input("Marque", "marque", { required: true })}{input("Modèle", "modele", { required: true })}<label className="block text-sm font-bold text-blue-900">Type *<select name="typeVehicule" value={form.typeVehicule} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option value="NEUF">Neuf</option><option value="OCCASION">Occasion</option></select></label>{!isNew && input("Année de fabrication", "anneeFabrication", { type: "number", min: "1900", required: true })}<label className="block text-sm font-bold text-blue-900">Carburant *<select name="typeCarburant" value={form.typeCarburant} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>ESSENCE</option><option>DIESEL</option><option>HYBRIDE</option><option>ELECTRIQUE</option><option>GPL</option><option>AUTRE</option></select></label><label className="block text-sm font-bold text-blue-900">Boîte *<select name="typeBoiteVitesse" value={form.typeBoiteVitesse} onChange={updateField} className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"><option>MANUELLE</option><option>AUTOMATIQUE</option></select></label></div></section><section><h2 className="text-xl font-black text-blue-900">Caractéristiques et prix</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{input("Kilométrage (km)", "kilometrageKm", { type: "number", min: "0", required: true })}{input("Puissance (ch)", "puissanceCh", { type: "number", min: "1" })}{input("Couleur", "couleur")}{input("Nombre de portes", "nombrePortes", { type: "number", min: "2", max: "5" })}{input("Nombre de places", "nombrePlaces", { type: "number", min: "1" })}{input("Prix HT (€)", "prixHt", { type: "number", min: "0", step: "0.01", required: true })}{!isNew && input("Prix TTC (€)", "prixTtc", { type: "number", min: "0", step: "0.01", required: true })}</div></section><label className="block text-sm font-bold text-blue-900">Description<textarea name="description" value={form.description} onChange={updateField} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 p-3 font-normal" /></label>{error && <p role="alert" className="rounded-lg bg-red-100 p-4 font-semibold text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-green-100 p-4 font-semibold text-green-700">{message}</p>}<button type="submit" className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-700">Demander la confirmation</button></form>
    {confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/60 p-4"><div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-black text-blue-900">Confirmer la modification</h2><p className="mt-3 text-slate-600">Voulez-vous vraiment enregistrer les nouvelles informations ?</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirming(false)} disabled={saving} className="rounded-lg bg-slate-200 px-4 py-2 font-bold text-slate-700">Annuler</button><button type="button" onClick={save} disabled={saving} className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white disabled:opacity-60">{saving ? "Enregistrement…" : "Oui, confirmer"}</button></div></div></div>}</div></div></main>;
}
