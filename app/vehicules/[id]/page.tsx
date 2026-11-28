"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, CarFront, Fuel, Gauge, Palette, Settings2, Users } from "lucide-react";
import { formatKm, formatPrice, toTTC } from "@/components/millesime/data";
import { getVehicles, VehicleLoader, VehicleSpecs } from "@/components/millesime/vehicles";

type VehicleImage = { id: number; url: string; texteAlternatif?: string | null };
type Vehicle = {
  id: number;
  name: string;
  image: string;
  imageAlt: string;
  priceHT: number;
  year: number;
  km: number;
  fuel: string;
  gearbox: string;
  puissanceCh?: number | null;
  couleur?: string | null;
  nombrePortes?: number | null;
  nombrePlaces?: number | null;
  statutCommercial?: string | null;
  statutApprovisionnement?: string | null;
  description?: string | null;
  images?: VehicleImage[];
};

function formatLabel(value?: string | null) {
  if (!value) return "Non renseigné";
  return value.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string | number }) {
  return <div className="rounded-lg bg-amber-50 p-4"><Icon className="h-5 w-5 text-red-600" aria-hidden="true" /><dt className="mt-2 text-xs font-bold uppercase text-slate-500">{label}</dt><dd className="mt-1 font-bold text-blue-900">{value}</dd></div>;
}

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const type = searchParams.get("type") === "occasions" ? "occasions" : "neufs";
  const [state, setState] = useState<{ vehicle: Vehicle | null; loading: boolean; error: string | null }>({ vehicle: null, loading: true, error: null });
  const [selectedImage, setSelectedImage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setState({ vehicle: null, loading: true, error: null });
    getVehicles(type, 100, controller.signal)
      .then((vehicles) => {
        const vehicle = vehicles.find((item) => String(item.id) === String(id));
        setState({ vehicle: vehicle ?? null, loading: false, error: vehicle ? null : "Véhicule introuvable." });
        setSelectedImage(vehicle?.image ?? "");
      })
      .catch((error) => { if (error.name !== "AbortError") setState({ vehicle: null, loading: false, error: "Impossible de charger ce véhicule." }); });
    return () => controller.abort();
  }, [id, type]);

  if (state.loading) return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><VehicleLoader count={1} /></div></main>;
  if (state.error || !state.vehicle) return <main className="min-h-screen bg-slate-50 px-4 py-12"><div className="mx-auto max-w-2xl rounded-xl bg-white p-8 text-center"><p className="font-semibold text-red-600">{state.error || "Véhicule introuvable."}</p><Link href={type === "neufs" ? "/neufs" : "/occassion"} className="mt-5 inline-block font-bold text-blue-900 hover:underline">Retour aux véhicules</Link></div></main>;

  const vehicle = state.vehicle;
  const isNew = type === "neufs";
  const images = vehicle.images?.length ? vehicle.images : [{ id: 0, url: vehicle.image, texteAlternatif: vehicle.imageAlt }];
  const currentImage = selectedImage || images[0].url;

  return <main className="min-h-screen bg-amber-400"><div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"><Link href={isNew ? "/neufs" : "/occassion"} className="inline-flex items-center gap-2 font-bold text-blue-900 hover:underline"><ArrowLeft className="h-5 w-5" aria-hidden="true" /> Retour aux véhicules</Link><div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]"><section><div className="overflow-hidden rounded-2xl bg-white shadow-xl"><img src={currentImage} alt={images.find((image) => image.url === currentImage)?.texteAlternatif || vehicle.imageAlt} className="aspect-[4/3] w-full object-cover" /></div>{images.length > 1 && <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">{images.map((image) => <button key={image.id} type="button" onClick={() => setSelectedImage(image.url)} className={`overflow-hidden rounded-lg bg-white ring-2 ${currentImage === image.url ? "ring-red-600" : "ring-transparent"}`} aria-label={`Afficher l'image ${image.id}`}><img src={image.url} alt={image.texteAlternatif || ""} className="aspect-square w-full object-cover" /></button>)}</div>}</section><section className="rounded-2xl bg-white p-6 shadow-xl sm:p-10"><p className="text-sm font-bold uppercase tracking-widest text-red-600">{isNew ? "Véhicule neuf" : "Véhicule d'occasion"}</p><h1 className="mt-2 text-3xl font-black text-blue-900 sm:text-4xl">{vehicle.name}</h1><dl className="mt-8 grid grid-cols-2 gap-4"><DetailItem icon={Calendar} label="Année" value={String(vehicle.year)} /><DetailItem icon={Gauge} label="Kilométrage" value={formatKm(vehicle.km)} /><DetailItem icon={Fuel} label="Carburant" value={formatLabel(vehicle.fuel)} /><DetailItem icon={Settings2} label="Boîte" value={formatLabel(vehicle.gearbox)} /><DetailItem icon={CarFront} label="Puissance" value={vehicle.puissanceCh ? `${vehicle.puissanceCh} ch` : "Non renseignée"} /><DetailItem icon={Palette} label="Couleur" value={vehicle.couleur || "Non renseignée"} /><DetailItem icon={CarFront} label="Portes" value={vehicle.nombrePortes ? String(vehicle.nombrePortes) : "Non renseigné"} /><DetailItem icon={Users} label="Places" value={vehicle.nombrePlaces ? String(vehicle.nombrePlaces) : "Non renseigné"} /></dl><div className="mt-8 rounded-lg bg-blue-900 p-5 text-white"><p className="text-xs font-bold uppercase tracking-wide text-amber-400">Prix export HT</p><p className="mt-1 text-3xl font-black">{formatPrice(vehicle.priceHT)}</p>{!isNew && <p className="mt-1 text-sm text-blue-100">Prix TTC France : {formatPrice(toTTC(vehicle.priceHT))}</p>}</div></section></div><section className="mt-8 grid gap-8 pb-8 lg:grid-cols-2"><div className="rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-black text-blue-900">Description</h2><p className="mt-4 whitespace-pre-line leading-relaxed text-slate-600">{vehicle.description || "Aucune description disponible pour ce véhicule."}</p></div><div className="rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-black text-blue-900">Disponibilité</h2><dl className="mt-4 space-y-4"><div className="flex justify-between gap-4 border-b pb-3"><dt className="text-slate-500">Statut commercial</dt><dd className="font-bold text-blue-900">{formatLabel(vehicle.statutCommercial)}</dd></div><div className="flex justify-between gap-4"><dt className="text-slate-500">Approvisionnement</dt><dd className="font-bold text-blue-900">{formatLabel(vehicle.statutApprovisionnement)}</dd></div></dl><Link href="/#contact" className="mt-6 block rounded-md bg-red-600 px-6 py-3.5 text-center font-bold text-white hover:bg-red-700">Demander des informations</Link></div></section></div></main>;
}
