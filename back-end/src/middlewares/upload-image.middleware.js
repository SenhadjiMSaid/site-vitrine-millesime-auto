import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { fileURLToPath } from "node:url";

const uploadsDirectory = fileURLToPath(new URL("../../uploads", import.meta.url));
const vehicleUploadsDirectory = path.join(uploadsDirectory, "vehicules");

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function getVehicleId(request) {
  const vehicleId = request.params.vehiculeId ?? request.params.id;

  if (!/^\d+$/.test(String(vehicleId ?? "")) || Number(vehicleId) < 1) {
    const error = new Error("Un identifiant de véhicule valide est nécessaire pour envoyer une image.");
    error.status = 400;
    error.code = "INVALID_VEHICLE_ID";
    throw error;
  }

  return String(vehicleId);
}

const storage = multer.diskStorage({
  destination(request, _file, callback) {
    try {
      const vehicleDirectory = path.join(vehicleUploadsDirectory, getVehicleId(request));
      fs.mkdirSync(vehicleDirectory, { recursive: true });
      callback(null, vehicleDirectory);
    } catch (error) {
      callback(error);
    }
  },
  filename(_request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

function fileFilter(_request, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
    const error = new Error("Seuls les fichiers JPEG, JPG, PNG et WEBP sont autorisés.");
    error.status = 400;
    error.code = "INVALID_IMAGE_TYPE";
    callback(error);
    return;
  }

  callback(null, true);
}

export const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

export function gererErreurUpload(error, _request, response, next) {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "La taille maximale d'une image est de 5 Mo."
      : "Erreur lors de l'envoi de l'image.";

    return response.status(400).json({ status: "error", message });
  }

  if (error?.code === "INVALID_IMAGE_TYPE") {
    return response.status(400).json({ status: "error", message: error.message });
  }

  return next(error);
}
