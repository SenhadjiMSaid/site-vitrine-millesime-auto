export default function Loading() {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50" aria-live="polite" aria-busy="true"><div className="flex flex-col items-center gap-4 text-blue-900"><span className="h-12 w-12 animate-spin rounded-full border-4 border-blue-900/20 border-t-red-600" aria-hidden="true" /><p className="font-bold">Chargement de la page…</p></div></main>;
}
