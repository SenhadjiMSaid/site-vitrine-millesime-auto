import { Quote, Star } from "lucide-react";
import { GARAGE, REVIEWS } from "./data";

function Stars({ className = "h-5 w-5" }) {
  return (
    <div className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${className} fill-amber-400 text-amber-400`} />
      ))}
    </div>
  );
}

export function Reviews() {
  return (
    <section id="avis" className="scroll-mt-20 bg-amber-50 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-widest text-red-600">Ils nous font confiance</p>
            <h2 className="mt-2 text-balance text-3xl font-black text-blue-900 sm:text-4xl">Avis clients</h2>
            <p className="mt-3 text-pretty text-lg text-blue-900/80">
              Une excellente réputation locale, construite sur la transparence et le service.
            </p>
          </div>

          <div className="flex items-center gap-5 rounded-2xl bg-blue-900 px-6 py-5 shadow-lg">
            <p className="text-5xl font-black text-amber-400">
              {GARAGE.rating.toLocaleString("fr-FR")}
              <span className="text-2xl text-white/70">/5</span>
            </p>
            <div>
              <Stars />
              <p className="mt-1 text-sm font-medium text-blue-100">
                {GARAGE.reviewCount} avis vérifiés
              </p>
            </div>
            <span className="sr-only">Note moyenne de {GARAGE.rating} sur 5</span>
          </div>
        </div>

        <ul className="grid gap-6 md:grid-cols-3">
          {REVIEWS.map((review) => (
            <li key={review.name}>
              <figure className="relative flex h-full flex-col rounded-xl bg-white p-6 shadow-md ring-1 ring-amber-200">
                <Quote className="absolute right-5 top-5 h-8 w-8 text-amber-300" aria-hidden="true" />
                <Stars className="h-4 w-4" />
                <span className="sr-only">5 étoiles sur 5</span>
                <blockquote className="mt-4 flex-1 leading-relaxed text-slate-700">
                  <p>{`« ${review.text} »`}</p>
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 font-bold text-white" aria-hidden="true">
                    {review.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block font-bold text-blue-900">{review.name}</span>
                    <span className="block text-sm text-slate-500">{review.location}</span>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
