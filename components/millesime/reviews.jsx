"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Quote, Star } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function Stars({ value }) {
  return <div className="flex gap-0.5" aria-label={`${value} étoiles sur 5`}>
    {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-5 w-5 ${i + 1 <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} aria-hidden="true" />)}
  </div>;
}

export function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const track = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/avis`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Impossible de charger les avis.");
        const data = await response.json();
        setReviews(data.avis ?? []);
      })
      .catch((cause) => { if (cause.name !== "AbortError") setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return undefined;
    const update = () => {
      setCanPrev(element.scrollLeft > 2);
      setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [reviews]);

  function slide(direction) {
    const element = track.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth, behavior: "smooth" });
  }

  const rated = reviews.filter((review) => review.note != null);
  const average = rated.length ? rated.reduce((sum, review) => sum + Number(review.note), 0) / rated.length : null;

  return <section id="avis" className="scroll-mt-20 bg-amber-50 py-16 md:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-xl"><p className="text-sm font-bold uppercase tracking-widest text-red-600">Ils nous font confiance</p><h2 className="mt-2 text-3xl font-black text-blue-900 sm:text-4xl">Avis clients</h2><p className="mt-3 text-lg text-blue-900/80">Les expériences partagées par nos clients.</p></div>
        {average !== null && <div className="flex items-center gap-5 rounded-2xl bg-blue-900 px-6 py-5 shadow-lg"><p className="text-5xl font-black text-amber-400">{average.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}<span className="text-2xl text-white/70">/5</span></p><div><Stars value={average} /><p className="mt-1 text-sm font-medium text-blue-100">{reviews.length} avis approuvés</p></div></div>}
      </div>
      {loading ? <p className="text-slate-600">Chargement des avis…</p> : error ? <p className="text-slate-600">Les avis sont momentanément indisponibles.</p> : reviews.length === 0 ? <p className="rounded-xl bg-white p-6 text-slate-600 shadow-sm">Les premiers avis seront affichés ici après validation.</p> : <>
        <ul ref={track} onScroll={() => { const element = track.current; if (element) { setCanPrev(element.scrollLeft > 2); setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 2); } }} className="-mx-2 flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {reviews.map((review) => <li key={review.id} className="w-full flex-none snap-start px-2 py-2 md:w-1/3"><figure className="relative flex h-full flex-col rounded-xl bg-white p-6 shadow-md ring-1 ring-amber-200"><Quote className="absolute right-5 top-5 h-8 w-8 text-amber-300" aria-hidden="true" /><Stars value={Number(review.note || 0)} /><blockquote className="mt-4 flex-1 leading-relaxed text-slate-700">{review.commentaire ? <p>« {review.commentaire} »</p> : <p>Avis noté {Number(review.note).toLocaleString("fr-FR")}/5</p>}</blockquote><figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 font-bold text-white" aria-hidden="true">{review.prenom.charAt(0)}</span><span><span className="block font-bold text-blue-900">{review.prenom} {review.nom.charAt(0)}.</span><span className="block text-sm text-slate-500">{review.lieu}</span></span></figcaption></figure></li>)}
        </ul>
        <div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => slide(-1)} disabled={!canPrev} aria-label="Voir les avis précédents" className="rounded-full bg-blue-900 p-3 text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-30"><ArrowLeft className="h-5 w-5" /></button><button type="button" onClick={() => slide(1)} disabled={!canNext} aria-label="Voir les avis suivants" className="rounded-full bg-blue-900 p-3 text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-30"><ArrowRight className="h-5 w-5" /></button></div>
      </>}
      <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-blue-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div><p className="text-lg font-extrabold">Vous avez été client chez nous ?</p><p className="mt-1 text-sm text-blue-100">Partagez votre expérience avec MILLESIME AUTO.</p></div>
        <Link href="/avis" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-bold text-blue-950 transition hover:bg-amber-300 sm:w-auto">Donner mon avis <ArrowUpRight className="h-5 w-5" aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
