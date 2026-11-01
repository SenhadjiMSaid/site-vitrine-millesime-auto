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
