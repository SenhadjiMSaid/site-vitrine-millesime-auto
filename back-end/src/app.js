import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import "./models/index.js";
import { gererErreurUpload } from "./middlewares/upload-image.middleware.js";
import accueilRoutes from "./routes/accueil.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import imagesVehiculesRoutes from "./routes/images-vehicules.routes.js";
import vehiculesRoutes from "./routes/vehicules.routes.js";

const uploadsDirectory = fileURLToPath(new URL("../uploads", import.meta.url));

const app = express();

const defaultDevelopmentOrigins = ["http://localhost:3000", "http://127.0.0.1:3000"];
const configuredOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = process.env.NODE_ENV === "production"
  ? configuredOrigins
  : [...new Set([...defaultDevelopmentOrigins, ...configuredOrigins])];

if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
  throw new Error("CORS_ORIGIN doit être configuré en production.");
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    const error = new Error("Origine CORS non autorisée.");
    error.status = 403;
    callback(error);
  },
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/uploads", express.static(uploadsDirectory));

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "millesime-auto-api",
  });
});

app.use("/api/accueil", accueilRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/vehicules", vehiculesRoutes);
app.use("/api/vehicules/:vehiculeId/images", imagesVehiculesRoutes);

app.use(gererErreurUpload);

app.use((_request, _response, next) => {
  const error = new Error("Route introuvable.");
  error.status = 404;
  next(error);
});

app.use((error, _request, response, _next) => {
  let status = Number.isInteger(error.status) ? error.status : 500;
  let message = status >= 500 ? "Une erreur interne est survenue." : error.message;

  if (error.name === "SequelizeValidationError") {
    status = 400;
    message = "Les données envoyées sont invalides.";
  } else if (error.name === "SequelizeUniqueConstraintError") {
    status = 409;
    message = error.publicMessage ?? "Une ressource avec ces informations existe déjà.";
  } else if (error.name === "SequelizeForeignKeyConstraintError") {
    status = 409;
    message = error.publicMessage ?? "Cette ressource ne peut pas être supprimée car elle est utilisée.";
  }

  if (status >= 500) {
    console.error(error);
  }

  response.status(status).json({
    status: "error",
    message,
  });
});

export default app;
