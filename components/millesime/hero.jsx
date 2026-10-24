import { ArrowRight, Globe, Ship, Truck } from "lucide-react";
import { GARAGE, formatPrice } from "./data";

export function Hero() {
  return (
    <section id="accueil" className="relative isolate overflow-hidden bg-blue-950">
      <img
        src="/images/facade-garage.png"
        alt="Façade du garage MILLESIME AUTO à Mulhouse"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-blue-950/95 via-blue-950/80 to-blue-950/30" aria-hidden="true" />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-28">
        <div className="text-white">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-900">
            Garage & Vente – Mulhouse
          </p>
          <h1 className="text-balance text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">
            Bienvenue chez <span className="text-amber-400">MILLESIME AUTO</span>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-blue-50">
            Spécialistes de la vente de véhicules neufs et d&apos;occasion destinés à l&apos;exportation,
            nous vous accompagnons de A à Z : sélection du véhicule, démarches administratives et
            organisation du transport. Notre atelier assure aussi l&apos;entretien, le dépannage et le
            lavage de votre voiture.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#neufs"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-6 py-3.5 font-bold text-white shadow-lg transition-colors hover:bg-red-700"
            >
              Voir les véhicules neufs
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center justify-center rounded-md bg-amber-400 px-6 py-3.5 font-bold text-blue-900 transition-colors hover:bg-amber-300"
            >
              Demander un devis
            </a>
          </div>
        </div>

        <aside
          aria-label="Information exportation"
          className="rounded-2xl border-4 border-red-600 bg-amber-400 p-6 shadow-2xl sm:p-8"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600 text-white">
              <Ship className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-red-600">Important</p>
              <h2 className="mt-1 text-balance text-2xl font-black leading-tight text-blue-900 sm:text-3xl">
                Véhicules 100% disponibles pour l&apos;exportation vers toute l&apos;Afrique du Nord (Algérie, Tunisie et Maroc)
              </h2>
            </div>
          </div>

          <p className="mt-5 flex items-center gap-2 rounded-lg bg-white/70 px-4 py-3 font-semibold text-blue-900">
            <Globe className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            Exportation également possible vers toute l&apos;Afrique du Nord
          </p>

          <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-blue-900 px-5 py-4 text-white">
            <span className="flex items-center gap-2 font-semibold">
              <Truck className="h-5 w-5 text-amber-400" aria-hidden="true" />
              Frais de transport
            </span>
            <span className="text-3xl font-black text-amber-400">{formatPrice(GARAGE.transportFee)}</span>
          </div>

          <p className="mt-4 text-sm font-medium text-blue-900/80">
            Prix des véhicules neufs affichés Hors Taxe (HT) pour l&apos;export.
          </p>
        </aside>
      </div>
    </section>
  );
}
