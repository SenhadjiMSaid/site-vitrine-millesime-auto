"use client";

import Link from "next/link";
import { formatPrice, toTTC } from "./data";
import { useVehicles, VehicleLoader, VehicleSpecs } from "./vehicles";

function VehicleCard({ vehicle, isNew }) {
  return <Link href={`/vehicules/${vehicle.id}?type=${vehicle.category}`} className="group overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-blue-900/10"><img src={vehicle.image} alt={vehicle.imageAlt} className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" /><div className="space-y-3 p-5"><h2 className="text-lg font-extrabold text-blue-900">{vehicle.name}</h2><VehicleSpecs vehicle={vehicle} /><p className="pt-2 text-2xl font-black text-blue-900">{formatPrice(vehicle.priceHT)} <span className="text-xs">HT</span></p>{!isNew && <p className="text-sm font-semibold text-red-600">TTC : {formatPrice(toTTC(vehicle.priceHT))}</p>}</div></Link>;
}

export default function VehicleListingPage({ type }) {
  const isNew = type === "new";
  const { vehicles, loading, error } = useVehicles(isNew ? "neufs" : "occasions");
  return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><nav className="flex flex-wrap gap-x-5 gap-y-2 font-bold text-red-600"><Link href="/" className="hover:underline">← Retour à l&apos;accueil</Link><Link href={isNew ? "/occassion" : "/neufs"} className="hover:underline">Voir les véhicules {isNew ? "d'occasion" : "neufs"}</Link></nav><p className="mt-10 text-sm font-bold uppercase tracking-widest text-red-600">Millésime Auto</p><h1 className="mt-2 text-4xl font-black text-blue-900">Tous nos véhicules {isNew ? "neufs" : "d'occasion"}</h1><p className="mt-3 max-w-2xl text-lg text-blue-900/75">Découvrez notre sélection complète de véhicules disponibles pour l&apos;exportation en Afrique du Nord.</p><div className="mt-10">{loading ? <VehicleLoader /> : error ? <p role="alert" className="rounded-lg bg-red-50 p-4 font-semibold text-red-700">Les véhicules sont momentanément indisponibles. Réessayez dans quelques instants.</p> : vehicles.length === 0 ? <p className="rounded-lg bg-white p-6 text-slate-600">Aucun véhicule disponible pour le moment.</p> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{vehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} isNew={isNew} />)}</div>}</div></div></main>;
}
