"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type ReviewStatus = "EN_ATTENTE" | "APPROUVE" | "REFUSE";
type Review = {
  id: number; nom: string; prenom: string; telephone: string; email: string | null;
  lieu: string; typeAvis: string | null; commentaire: string | null; note: string | null;
  statut: ReviewStatus; createdAt: string;
};
const statusLabels: Record<ReviewStatus, string> = { EN_ATTENTE: "En attente", APPROUVE: "Approuvé", REFUSE: "Refusé" };
const typeLabels: Record<string, string> = { achat: "Achat d’un véhicule", entretien: "Entretien", dossier: "Traitement de dossier", autre: "Autre" };

export function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updating, setUpdating] = useState<number | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/admin/avis?page=${page}&limit=20`, { credentials: "include", cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Impossible de charger les avis.");
      setReviews(data.avis ?? []);
      setTotalPages(Math.max(1, data.pagination?.totalPages ?? 1));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de charger les avis.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void loadReviews(); }, [loadReviews]);

  async function updateStatus(review: Review, statut: "APPROUVE" | "REFUSE") {
    setUpdating(review.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/api/admin/avis/${review.id}/statut`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Impossible de modifier l’avis.");
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, statut } : item));
      setMessage(`Avis de ${review.prenom} ${review.nom} ${statut === "APPROUVE" ? "approuvé" : "refusé"}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de modifier l’avis.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <section className="mt-12 rounded-xl bg-white p-4 shadow sm:p-6" aria-labelledby="admin-reviews-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-bold uppercase tracking-widest text-red-600">Modération</p><h2 id="admin-reviews-title" className="mt-1 text-2xl font-black text-blue-900">Gestion des avis</h2></div>
        <button type="button" onClick={() => void loadReviews()} className="rounded-lg bg-blue-900 px-4 py-2 font-bold text-white hover:bg-blue-800">Actualiser</button>
      </div>
      {message && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 font-semibold text-green-800">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 font-semibold text-red-700">{error}</p>}
      {loading ? <p className="mt-6 text-slate-600">Chargement des avis…</p> : reviews.length === 0 ? <p className="mt-6 rounded-lg bg-slate-50 p-4 text-slate-600">Aucun avis pour le moment.</p> : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead><tr className="border-b bg-slate-50 text-blue-900"><th className="p-3">Client</th><th className="p-3">Contact / lieu</th><th className="p-3">Avis</th><th className="p-3">Note</th><th className="p-3">Statut</th><th className="p-3">Date</th><th className="p-3">Actions</th></tr></thead>
            <tbody>{reviews.map((review) => <tr key={review.id} className="border-b align-top last:border-0">
              <td className="p-3 font-bold text-blue-900">{review.prenom} {review.nom}</td>
              <td className="p-3"><span className="block">{review.telephone}</span>{review.email && <span className="block break-all text-slate-600">{review.email}</span>}<span className="block text-slate-600">{review.lieu}</span></td>
              <td className="max-w-xs p-3"><span className="font-semibold text-blue-900">{review.typeAvis ? (typeLabels[review.typeAvis] ?? review.typeAvis) : "—"}</span><p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{review.commentaire || "Aucun commentaire"}</p></td>
              <td className="p-3 font-bold text-amber-600">{review.note ? `${review.note}/5` : "—"}</td>
              <td className="p-3"><span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${review.statut === "APPROUVE" ? "bg-green-100 text-green-800" : review.statut === "REFUSE" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-900"}`}>{statusLabels[review.statut]}</span></td>
              <td className="p-3 text-slate-600">{new Date(review.createdAt).toLocaleDateString("fr-FR")}</td>
              <td className="p-3"><div className="flex flex-col gap-2"><button type="button" disabled={updating !== null || review.statut === "APPROUVE"} onClick={() => void updateStatus(review, "APPROUVE")} className="rounded-lg bg-green-600 px-3 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Approuver</button><button type="button" disabled={updating !== null || review.statut === "REFUSE"} onClick={() => void updateStatus(review, "REFUSE")} className="rounded-lg bg-red-600 px-3 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Refuser</button></div></td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      <div className="mt-5 flex items-center justify-end gap-3 text-sm font-semibold text-blue-900"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Précédent</button><span>Page {page} / {totalPages}</span><button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Suivant</button></div>
    </section>
  );
}
