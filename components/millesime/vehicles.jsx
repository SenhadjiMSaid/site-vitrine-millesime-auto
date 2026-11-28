"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, Fuel, Gauge, Settings2, Sparkles } from "lucide-react";
import { formatKm, formatPrice, toTTC } from "./data";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const FALLBACK_IMAGES = { neufs: "/images/neuf-suv.png", occasions: "/images/occasion-compacte.png" };

function normaliserVehicule(vehicle, category) {
  const image = vehicle.images?.[0];
  return { ...vehicle, category, name: `${vehicle.marque} ${vehicle.modele}`, image: image?.url || FALLBACK_IMAGES[category], imageAlt: image?.texteAlternatif || `${vehicle.marque} ${vehicle.modele}`, year: vehicle.anneeFabrication, km: vehicle.kilometrageKm, fuel: vehicle.typeCarburant, gearbox: vehicle.typeBoiteVitesse, priceHT: Number(vehicle.prixHt) };
}

export async function getVehicles(category, limit = 100, signal) {
  const response = await fetch(`${API_URL}/api/vehicules/${category}?page=1&limit=${limit}`, { signal });
  if (!response.ok) throw new Error("Impossible de charger les véhicules.");
  const data = await response.json();
  const totalPages = data.pagination?.totalPages || 1;
  const remainingPages = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) =>
    fetch(`${API_URL}/api/vehicules/${category}?page=${index + 2}&limit=${limit}`, { signal }).then((pageResponse) => {
      if (!pageResponse.ok) throw new Error("Impossible de charger les véhicules.");
      return pageResponse.json();
    }),
  ));
  return [data, ...remainingPages].flatMap((page) => page.vehicules || []).map((vehicle) => normaliserVehicule(vehicle, category));
}

export function useVehicles(category, limit = 100, enabled = true) {
  const [state, setState] = useState({ vehicles: /** @type {any[]} */ ([]), loading: true, error: null });
  useEffect(() => {
    if (!enabled) {
      setState({ vehicles: [], loading: false, error: null });
      return undefined;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
    setState({ vehicles: [], loading: true, error: null });
    getVehicles(category, limit, controller.signal)
      .then((vehicles) => setState({ vehicles, loading: false, error: null }))
      .catch((error) => { if (error.name !== "AbortError" || timedOut) setState({ vehicles: [], loading: false, error: timedOut ? "Le serveur met trop de temps à répondre." : error.message }); });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [category, limit, enabled]);
  return state;
}

export function VehicleSpecs({ vehicle }) {
  const specs = [
    { icon: Calendar, label: "Année", value: vehicle.year },
    { icon: Gauge, label: "Kilométrage", value: formatKm(vehicle.km) },
    { icon: Fuel, label: "Carburant", value: vehicle.fuel },
    { icon: Settings2, label: "Boîte", value: vehicle.gearbox },
  ];
  return <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-slate-600">{specs.map(({ icon: Icon, label, value }) => <div key={label} className="flex items-center gap-1.5"><Icon className="h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" /><dt className="sr-only">{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function VehicleCard({ vehicle, badge, children }) {
  return <Link href={`/vehicules/${vehicle.id}?type=${vehicle.category}`} className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-blue-900/10 transition-transform hover:-translate-y-1"><div className="relative aspect-[4/3] overflow-hidden bg-slate-100"><img src={vehicle.image} alt={vehicle.imageAlt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /><span className="absolute left-3 top-3 rounded-md bg-red-600 px-2.5 py-1 text-xs font-bold uppercase text-white">{badge}</span></div><div className="flex flex-1 flex-col gap-4 p-5"><h3 className="text-lg font-extrabold leading-tight text-blue-900">{vehicle.name}</h3><VehicleSpecs vehicle={vehicle} /><div className="mt-auto">{children}</div></div></Link>;
}

function SectionTitle({ eyebrow, title, description }) { return <div className="mb-10 max-w-2xl"><p className="text-sm font-bold uppercase tracking-widest text-red-600">{eyebrow}</p><h2 className="mt-2 text-balance text-3xl font-black text-blue-900 sm:text-4xl">{title}</h2><p className="mt-3 text-pretty text-lg text-blue-900/80">{description}</p></div>; }

export function VehicleLoader({ count = 4 }) { return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Chargement des véhicules" aria-busy="true">{Array.from({ length: count }, (_, index) => <div key={index} className="overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-blue-900/10"><div className="aspect-[4/3] animate-pulse bg-slate-200" /><div className="space-y-4 p-5"><div className="h-6 animate-pulse rounded bg-slate-200" /><div className="h-16 animate-pulse rounded bg-slate-100" /><div className="h-12 animate-pulse rounded bg-slate-200" /></div></div>)}</div>; }
function VehicleError() { return <p role="alert" className="rounded-lg bg-red-50 p-4 font-semibold text-red-700">Les véhicules sont momentanément indisponibles. Réessayez dans quelques instants.</p>; }

export function NewVehicles() {
  const { vehicles, loading, error } = useVehicles("neufs", 100);
  return <section id="neufs" className="scroll-mt-20 bg-amber-400 py-16 md:py-24"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><SectionTitle eyebrow="Notre spécialité" title="Véhicules Neufs" description="Des véhicules neufs, 0 km, prêts pour l'exportation. Tous nos prix sont affichés Hors Taxe." /><p className="mb-10 inline-flex items-center gap-2 self-start rounded-full bg-blue-900 px-4 py-2 text-sm font-bold text-amber-400 md:self-auto"><Sparkles className="h-4 w-4" aria-hidden="true" />Prix export HT</p></div>{loading ? <VehicleLoader /> : error ? <VehicleError /> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{vehicles.slice(0, 4).map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} badge="Neuf"><div className="flex items-end justify-between gap-2 rounded-lg bg-blue-900 px-4 py-3"><span className="text-xs font-bold uppercase tracking-wide text-amber-400">Prix HT</span><span className="text-2xl font-black text-white">{formatPrice(vehicle.priceHT)}</span></div></VehicleCard>)}</div>}<Link href="/neufs" className="mt-8 inline-flex items-center gap-2 rounded-md bg-blue-900 px-5 py-3 font-bold text-amber-400 transition-colors hover:bg-blue-800">Voir tous les véhicules neufs <span aria-hidden="true">→</span></Link></div></section>;
}

export function UsedVehicles() {
  const { vehicles, loading, error } = useVehicles("occasions", 100);
  return <section id="occasions" className="scroll-mt-20 bg-white py-16 md:py-24"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><SectionTitle eyebrow="Contrôlés & garantis" title="Véhicules d'Occasion" description="Une sélection d'occasions révisées dans notre atelier. Prix HT pour l'export, prix TTC pour la vente en France." />{loading ? <VehicleLoader count={3} /> : error ? <VehicleError /> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{vehicles.slice(0, 4).map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} badge="Occasion"><div className="grid grid-cols-2 overflow-hidden rounded-lg ring-1 ring-blue-900/15"><div className="bg-blue-900 px-4 py-3"><p className="text-xs font-bold uppercase tracking-wide text-amber-400">Prix HT · Export</p><p className="text-xl font-black text-white">{formatPrice(vehicle.priceHT)}</p></div><div className="bg-amber-50 px-4 py-3"><p className="text-xs font-bold uppercase tracking-wide text-red-600">Prix TTC</p><p className="text-xl font-black text-blue-900">{formatPrice(toTTC(vehicle.priceHT))}</p></div></div></VehicleCard>)}</div>}<Link href="/occassion" className="mt-8 inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-3 font-bold text-white transition-colors hover:bg-red-700">Voir tous les véhicules d&apos;occasion <span aria-hidden="true">→</span></Link></div></section>;
}
