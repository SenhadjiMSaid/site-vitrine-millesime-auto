"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NEW_VEHICLES, USED_VEHICLES } from "@/components/millesime/data";
import { ADMIN_SESSION_KEY } from "@/lib/admin-auth";

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("new");
  const [message, setMessage] = useState("");
  const vehicles = tab === "new" ? NEW_VEHICLES : USED_VEHICLES;

  useEffect(() => {
    setLoggedIn(window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "active");
  }, []);

  function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (account === "Millesime2026Mulhouse" && password === "68-31-1000auto") {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, "active");
      setLoggedIn(true);
    }
  }

  if (loggedIn === null) {
    return <main className="flex min-h-screen items-center justify-center bg-blue-950"><span className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" aria-label="Vérification de la session" /></main>;
  }

  if (!loggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-blue-950 px-4">
        <form onSubmit={login} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-red-600">Espace privé</p>
          <h1 className="mt-2 text-3xl font-black text-blue-900">Administration</h1>
          <p className="mt-2 text-slate-600">Connectez-vous pour gérer le catalogue.</p>
          <label className="mt-6 block text-sm font-bold text-blue-900">Nom du compte<input value={account} onChange={(event) => setAccount(event.target.value)} className="mt-2 w-full rounded-lg border p-3" required /></label>
          <label className="mt-4 block text-sm font-bold text-blue-900">Mot de passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border p-3" required /></label>
          <button className="mt-6 w-full rounded-lg bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700">Se connecter</button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-widest text-red-600">Millesime Auto</p><h1 className="text-3xl font-black text-blue-900">Gestion des véhicules</h1></div><Link href="/" className="rounded-lg bg-blue-900 px-4 py-2 font-bold text-white">Voir le site</Link></div>
        <div className="mt-8 flex gap-2"><button onClick={() => setTab("new")} className={`rounded-lg px-4 py-2 font-bold ${tab === "new" ? "bg-amber-400 text-blue-900" : "bg-white text-blue-900"}`}>Véhicules neufs</button><button onClick={() => setTab("used")} className={`rounded-lg px-4 py-2 font-bold ${tab === "used" ? "bg-amber-400 text-blue-900" : "bg-white text-blue-900"}`}>Véhicules d&apos;occasion</button></div>
        <div className="mt-6 rounded-xl bg-white p-6 shadow">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-blue-900">Catalogue {tab === "new" ? "neuf" : "occasion"}</h2><Link href={`/admin/ajouter?type=${tab}`} className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-700">+ Ajouter un véhicule</Link></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead><tr className="border-b text-sm text-slate-500"><th className="p-3">Véhicule</th><th className="p-3">Année</th><th className="p-3">Prix HT</th><th className="p-3">Actions</th></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.id} className="border-b last:border-0"><td className="p-3 font-bold text-blue-900">{vehicle.name}</td><td className="p-3">{vehicle.year}</td><td className="p-3">{vehicle.priceHT} €</td><td className="flex gap-2 p-3"><Link href={`/admin/modifier/${vehicle.id}`} className="rounded bg-blue-100 px-3 py-1 font-bold text-blue-900">Modifier</Link><button onClick={() => setMessage(`Suppression de ${vehicle.name} à confirmer.`)} className="rounded bg-red-100 px-3 py-1 font-bold text-red-700">Supprimer</button></td></tr>)}</tbody></table></div>
          {message && <p className="mt-5 rounded-lg bg-amber-100 p-3 font-semibold text-blue-900">{message}</p>}
        </div>
      </div>
    </main>
  );
}
