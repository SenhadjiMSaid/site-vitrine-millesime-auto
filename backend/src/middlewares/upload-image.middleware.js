import path from "node:path";
import multer from "multer";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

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
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

export function gererErreurUpload(error, _request, response, next) {
  if (error instanceof multer.MulterError) {
    let message = "Erreur lors de l'envoi de l'image.";
    if (error.code === "LIMIT_FILE_SIZE") {
      message = "La taille maximale d'une image est de 5 Mo.";
    } else if (error.code === "LIMIT_UNEXPECTED_FILE" && error.field === "images") {
      message = "Un véhicule ne peut pas recevoir plus de 10 images.";
    }

    return response.status(400).json({ status: "error", message });
  }

  if (error?.code === "INVALID_IMAGE_TYPE") {
    return response.status(400).json({ status: "error", message: error.message });
  }

  return next(error);
}
