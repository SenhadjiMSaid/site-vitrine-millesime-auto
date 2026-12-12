"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useVehicles, VehicleLoader } from "@/components/millesime/vehicles";
import { AdminReviews } from "@/components/millesime/admin-reviews";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [authPending, setAuthPending] = useState(false);
  const [tab, setTab] = useState<"new" | "used">("new");
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const category = tab === "new" ? "neufs" : "occasions";
  const { vehicles, loading, error } = useVehicles(category, 100, loggedIn === true);
  const displayedVehicles = vehicles.filter((vehicle) => !deletedIds.includes(vehicle.id));

  useEffect(() => {
    fetch(`${API_URL}/api/auth/me`, { credentials: "include" })
      .then((response) => setLoggedIn(response.ok))
      .catch(() => setLoggedIn(false));
  }, []);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setAuthPending(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant: account, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Connexion impossible.");
      const session = await fetch(`${API_URL}/api/auth/me`, { credentials: "include" });
      if (!session.ok) throw new Error("La session n’a pas pu être établie. Vérifiez la configuration des cookies du backend.");
      setLoggedIn(true);
      setPassword("");
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Connexion impossible.");
    } finally {
      setAuthPending(false);
    }
  }

  async function logout() {
    setAuthPending(true);
    setErrorMessage("");
    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("Déconnexion impossible. Veuillez réessayer.");
      setLoggedIn(false);
      setAccount("");
      setPassword("");
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Déconnexion impossible.");
    } finally {
      setAuthPending(false);
    }
  }

  async function deleteVehicle() {
    if (!selectedVehicle) return;
    setDeleting(true);
    setErrorMessage("");
    try {
      const response = await fetch(`${API_URL}/api/vehicules/${category}/${selectedVehicle.id}`, { method: "DELETE", credentials: "include" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "La suppression du véhicule a échoué.");
      setDeletedIds((current) => [...current, selectedVehicle.id]);
      setMessage(`Le véhicule ${selectedVehicle.name} a été supprimé.`);
      setSelectedVehicle(null);
    } catch (deleteError) {
      setErrorMessage(deleteError instanceof Error ? deleteError.message : "La suppression du véhicule a échoué.");
    } finally {
      setDeleting(false);
    }
  }

  if (loggedIn === null) return <main className="flex min-h-screen items-center justify-center bg-blue-950"><span className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" aria-label="Vérification de la session" /></main>;
  if (!loggedIn) return <main className="flex min-h-screen items-center justify-center bg-blue-950 px-4"><form onSubmit={login} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Espace privé</p><h1 className="mt-2 text-3xl font-black text-blue-900">Administration</h1><p className="mt-2 text-slate-600">Connectez-vous pour gérer le catalogue.</p><label className="mt-6 block text-sm font-bold text-blue-900">Nom du compte<input value={account} onChange={(event) => setAccount(event.target.value)} className="mt-2 w-full rounded-lg border p-3" required /></label><label className="mt-4 block text-sm font-bold text-blue-900">Mot de passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border p-3" required /></label>{errorMessage && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{errorMessage}</p>}<button disabled={authPending} className="mt-6 w-full rounded-lg bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-60">{authPending ? "Connexion…" : "Se connecter"}</button></form></main>;

  return <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="text-3xl font-black text-blue-900">Gestion des véhicules</h1></div><div className="flex flex-wrap gap-2"><Link href="/" className="rounded-lg bg-blue-900 px-4 py-2 font-bold text-white">Voir le site</Link><button type="button" onClick={logout} disabled={authPending} className="rounded-lg bg-white px-4 py-2 font-bold text-blue-900 shadow disabled:opacity-60">Se déconnecter</button></div></div><div className="mt-8 flex gap-2"><button onClick={() => { setTab("new"); setMessage(""); setErrorMessage(""); }} className={`rounded-lg px-4 py-2 font-bold ${tab === "new" ? "bg-amber-400 text-blue-900" : "bg-white text-blue-900"}`}>Véhicules neufs</button><button onClick={() => { setTab("used"); setMessage(""); setErrorMessage(""); }} className={`rounded-lg px-4 py-2 font-bold ${tab === "used" ? "bg-amber-400 text-blue-900" : "bg-white text-blue-900"}`}>Véhicules d&apos;occasion</button></div><div className="mt-6 rounded-xl bg-white p-6 shadow"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-blue-900">Catalogue {tab === "new" ? "neuf" : "occasion"}</h2><Link href={`/admin/ajouter?type=${tab}`} className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-700">+ Ajouter un véhicule</Link></div>{message && <p role="status" className="mt-5 rounded-lg bg-green-100 p-3 font-semibold text-green-800">{message}</p>}{errorMessage && <p role="alert" className="mt-5 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{errorMessage}</p>}<div className="mt-5">{loading ? <VehicleLoader count={3} /> : error ? <p role="alert" className="rounded-lg bg-red-50 p-4 font-semibold text-red-700">{error}</p> : displayedVehicles.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-slate-600">Aucun véhicule dans cette catégorie.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead><tr className="border-b text-sm text-slate-500"><th className="p-3">Véhicule</th><th className="p-3">Année</th><th className="p-3">Prix HT</th><th className="p-3">Actions</th></tr></thead><tbody>{displayedVehicles.map((vehicle) => <tr key={vehicle.id} className="border-b last:border-0"><td className="p-3 font-bold text-blue-900">{vehicle.name}<span className="block text-xs font-normal text-slate-500">{vehicle.version}</span></td><td className="p-3">{vehicle.year}</td><td className="p-3">{vehicle.priceHT} €</td><td className="flex gap-2 p-3"><Link href={`/admin/modifier/${vehicle.id}?type=${tab}`} className="rounded bg-blue-100 px-3 py-1 font-bold text-blue-900">Modifier</Link><button onClick={() => { setSelectedVehicle(vehicle); setMessage(""); setErrorMessage(""); }} className="rounded bg-red-100 px-3 py-1 font-bold text-red-700">Supprimer</button></td></tr>)}</tbody></table></div>}</div></div><AdminReviews /></div>{selectedVehicle && <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/60 p-4"><div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 id="delete-title" className="text-xl font-black text-blue-900">Confirmer la suppression</h2><p className="mt-3 text-slate-600">Voulez-vous vraiment supprimer le véhicule <strong>{selectedVehicle.name}</strong> ?</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setSelectedVehicle(null)} disabled={deleting} className="rounded-lg bg-slate-200 px-4 py-2 font-bold text-slate-700">Annuler</button><button type="button" onClick={deleteVehicle} disabled={deleting} className="inline-flex min-w-28 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">{deleting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}{deleting ? "Suppression…" : "Confirmer"}</button></div></div></div>}</main>;
}
