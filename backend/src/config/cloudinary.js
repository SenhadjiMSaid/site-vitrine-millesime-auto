import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";

function lireConfigurationCloudinary() {
  const variablesManquantes = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ].filter((nom) => !process.env[nom]);

  if (variablesManquantes.length > 0) {
    const error = new Error("La configuration Cloudinary est incomplète.");
    error.status = 503;
    error.code = "CLOUDINARY_NOT_CONFIGURED";
    throw error;
  }

  return {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  };
}

function configurerCloudinary() {
  cloudinary.config(lireConfigurationCloudinary());
}

export function envoyerBufferCloudinary(buffer, options = {}) {
  configurerCloudinary();

  return new Promise((resolve, reject) => {
    const flux = cloudinary.uploader.upload_stream(
      { resource_type: "image", ...options },
      (error, resultat) => {
        if (error) {
          const controlledError = new Error("L'envoi de l'image vers Cloudinary a échoué.");
          controlledError.status = 503;
          controlledError.code = "CLOUDINARY_UPLOAD_FAILED";
          controlledError.cause = error;
          reject(controlledError);
          return;
        }
        resolve(resultat);
      },
    );

    flux.end(buffer);
  });
}

export async function supprimerImageCloudinary(publicId) {
  if (!publicId || typeof publicId !== "string") {
    const error = new Error("La référence Cloudinary de l'image est invalide.");
    error.status = 500;
    error.code = "INVALID_CLOUDINARY_PUBLIC_ID";
    throw error;
  }

  configurerCloudinary();

  let resultat;
  try {
    resultat = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (cause) {
    const error = new Error("La suppression de l'image Cloudinary a échoué.");
    error.status = 503;
    error.code = "CLOUDINARY_DELETE_FAILED";
    error.cause = cause;
    throw error;
  }

  if (!resultat || !["ok", "not found"].includes(resultat.result)) {
    const error = new Error("La suppression de l'image Cloudinary a échoué.");
    error.status = 503;
    error.code = "CLOUDINARY_DELETE_FAILED";
    throw error;
  }

  return resultat;
}
