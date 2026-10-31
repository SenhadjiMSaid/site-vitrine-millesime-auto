import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Fuel, Gauge, Settings2 } from "lucide-react";
import {
  NEW_VEHICLES,
  USED_VEHICLES,
  formatKm,
  formatPrice,
  toTTC,
} from "@/components/millesime/data";

export function generateStaticParams() {
  return [...NEW_VEHICLES, ...USED_VEHICLES].map(({ id }) => ({ id }));
}

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = [...NEW_VEHICLES, ...USED_VEHICLES].find(
    (item) => item.id === id,
  );

  if (!vehicle) notFound();

  const isNew = vehicle.id.startsWith("n");
  const specs = [
    [Calendar, "Année", vehicle.year],
    [Gauge, "Kilométrage", formatKm(vehicle.km)],
    [Fuel, "Carburant", vehicle.fuel],
    [Settings2, "Boîte", vehicle.gearbox],
  ] as const;

  return (
    <>
      <main className="min-h-screen bg-amber-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 pt-6 text-sm font-bold text-blue-900 sm:px-6 lg:px-8">
          <Link href="/" className="hover:underline">
            ← Retour à l&apos;accueil
          </Link>
          <Link
            href={isNew ? "/neufs" : "/occassion"}
            className="hover:underline"
          >
            Voir tous les véhicules {isNew ? "neufs" : "d&apos;occasion"}
          </Link>
        </div>
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <Link
            href="/#neufs"
            className="inline-flex items-center gap-2 font-bold text-blue-900 hover:underline"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Retour aux
            véhicules
          </Link>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
              <img
                src={vehicle.image}
                alt={`${vehicle.name} ${vehicle.version}`}
                className="h-full min-h-80 w-full object-cover"
              />
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-10">
              <p className="text-sm font-bold uppercase tracking-widest text-red-600">
                {isNew ? "Véhicule neuf" : "Véhicule d'occasion"}
              </p>
              <h1 className="mt-2 text-3xl font-black text-blue-900 sm:text-4xl">
                {vehicle.name}
              </h1>
              <p className="mt-2 text-lg text-slate-500">{vehicle.version}</p>
              <dl className="mt-8 grid grid-cols-2 gap-4">
                {specs.map(([Icon, label, value]) => (
                  <div key={label} className="rounded-lg bg-amber-50 p-4">
                    <Icon className="h-5 w-5 text-red-600" aria-hidden="true" />
                    <dt className="mt-2 text-xs font-bold uppercase text-slate-500">
                      {label}
                    </dt>
                    <dd className="font-bold text-blue-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 rounded-lg bg-blue-900 p-5 text-white">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-400">
                  Prix export HT
                </p>
                <p className="mt-1 text-3xl font-black">
                  {formatPrice(vehicle.priceHT)}
                </p>
                {!isNew && (
                  <p className="mt-1 text-sm text-blue-100">
                    Prix TTC France : {formatPrice(toTTC(vehicle.priceHT))}
                  </p>
                )}
              </div>
              <Link
                href="/#contact"
                className="mt-5 block rounded-md bg-red-600 px-6 py-3.5 text-center font-bold text-white hover:bg-red-700"
              >
                Demander des informations ou être intéressé
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
