import { Droplets, Ship, Truck, Wrench } from "lucide-react";

const SERVICES = [
  {
    icon: Ship,
    title: "Vente & Export",
    description: "Un accompagnement complet pour votre achat et votre projet d'exportation en Afrique du Nord.",
    items: ["Livraison à domicile en Algérie sur devis", "Billet de bateau à tarif réduit", "Démarches administratives en Algérie sur devis"],
  },
  {
    icon: Wrench,
    title: "Entretien",
    description: "Mécanique générale, révisions constructeur, vidange, freins, distribution et diagnostic électronique.",
    items: ["Révision & vidange", "Freinage & pneus", "Diagnostic"],
  },
  {
    icon: Truck,
    title: "Dépannage",
    description: "Remorquage et assistance rapide en cas de panne ou d'accident sur Mulhouse et ses environs.",
    items: ["Remorquage", "Assistance panne", "Intervention rapide"],
  },
  {
    icon: Droplets,
    title: "Lavage",
    description: "Nettoyage intérieur et extérieur soigné pour redonner à votre véhicule son éclat d'origine.",
    items: ["Lavage extérieur", "Aspiration & intérieur", "Finition soignée"],
  },
];

export function Services() {
  return (
    <section id="services" className="scroll-mt-20 bg-blue-900 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-amber-400">Notre atelier</p>
          <h2 className="mt-2 text-balance text-3xl font-black text-white sm:text-4xl">Services Garage</h2>
          <p className="mt-3 text-pretty text-lg text-blue-100">
            Au-delà de la vente, notre équipe prend soin de votre véhicule au quotidien.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {SERVICES.map(({ icon: Icon, title, description, items }) => (
            <article key={title} className="flex flex-col rounded-xl border-t-4 border-red-600 bg-white p-6 shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-amber-400 text-blue-900">
                <Icon className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-blue-900">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{description}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {items.map((item) => (
                  <li key={item} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-blue-900">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
