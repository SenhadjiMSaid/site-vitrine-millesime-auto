import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

function lireConfigurationSupabase() {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    const error = new Error("La configuration Supabase Storage est incomplète.");
    error.status = 503;
    error.code = "SUPABASE_STORAGE_NOT_CONFIGURED";
    throw error;
  }

  try {
    const parsedUrl = new URL(url);
    if (!parsedUrl.protocol.startsWith("http")) throw new Error("URL invalide");
  } catch {
    const error = new Error("SUPABASE_URL est invalide.");
    error.status = 503;
    error.code = "SUPABASE_STORAGE_INVALID_URL";
    throw error;
  }

  return { url, serviceRoleKey };
}

let client;

export function obtenirClientSupabase() {
  if (!client) {
    const { url, serviceRoleKey } = lireConfigurationSupabase();
    client = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return client;
}

export function obtenirBucketImages() {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "vehicules";
}

export function obtenirUrlPubliqueStorage(storagePath) {
  const { data } = obtenirClientSupabase()
    .storage
    .from(obtenirBucketImages())
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export async function envoyerBufferStorage(buffer, storagePath, contentType) {
  const { data, error } = await obtenirClientSupabase()
    .storage
    .from(obtenirBucketImages())
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error || !data?.path) {
    const controlledError = new Error("L'envoi de l'image vers Supabase Storage a échoué.");
    controlledError.status = 503;
    controlledError.code = "SUPABASE_STORAGE_UPLOAD_FAILED";
    controlledError.cause = error;
    throw controlledError;
  }

  return data.path;
}

export async function supprimerObjetStorage(storagePath) {
  const { error } = await obtenirClientSupabase()
    .storage
    .from(obtenirBucketImages())
    .remove([storagePath]);

  if (error) {
    const controlledError = new Error("La suppression de l'image dans Supabase Storage a échoué.");
    controlledError.status = 503;
    controlledError.code = "SUPABASE_STORAGE_DELETE_FAILED";
    controlledError.cause = error;
    throw controlledError;
  }
}
