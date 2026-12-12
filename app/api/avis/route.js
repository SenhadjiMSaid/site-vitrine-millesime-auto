const API_URL = process.env.BACKEND_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function POST(request) {
  let payload;
  try { payload = await request.json(); } catch {
    return Response.json({ message: "Requête invalide." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json({ message: "Requête invalide." }, { status: 400 });
  }

  const review = {
    prenom: payload.firstName,
    nom: payload.lastName,
    telephone: payload.phone,
    email: payload.email || undefined,
    lieu: payload.location,
    typeAvis: payload.type,
    commentaire: payload.comment,
    note: payload.rating,
    website: payload.website,
  };

  try {
    const response = await fetch(`${API_URL}/api/avis`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "" },
      body: JSON.stringify(review),
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json({ message: "Le service d’avis est momentanément indisponible." }, { status: 503 });
  }
}
