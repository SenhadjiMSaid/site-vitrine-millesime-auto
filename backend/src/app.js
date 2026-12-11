import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { gererErreurUpload } from "./middlewares/upload-image.middleware.js";
import accueilRoutes from "./routes/accueil.routes.js";
import adminAvisRoutes from "./routes/admin-avis.routes.js";
import authRoutes from "./routes/auth.routes.js";
import avisRoutes from "./routes/avis.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import { creerRoutesImagesVehicules } from "./routes/images-vehicules.routes.js";
import { creerRoutesVehicules } from "./routes/vehicules.routes.js";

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
  credentials: true,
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
app.use(cookieParser());
app.use("/uploads", express.static(uploadsDirectory));

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "millesime-auto-api",
  });
});

app.use("/api/accueil", accueilRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin/avis", adminAvisRoutes);
app.use("/api/avis", avisRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/vehicules/neufs", creerRoutesVehicules("neufs"));
app.use("/api/vehicules/occasions", creerRoutesVehicules("occasions"));
app.use(
  "/api/vehicules/neufs/:vehiculeId/images",
  creerRoutesImagesVehicules("neufs"),
);
app.use(
  "/api/vehicules/occasions/:vehiculeId/images",
  creerRoutesImagesVehicules("occasions"),
);

app.use(gererErreurUpload);

app.use((_request, _response, next) => {
  const error = new Error("Route introuvable.");
  error.status = 404;
  next(error);
});

app.use((error, _request, response, _next) => {
  let status = Number.isInteger(error.status) ? error.status : 500;
  let message = status >= 500 ? "Une erreur interne est survenue." : error.message;

  if (status >= 500) {
    console.error(error);
  }

  response.status(status).json({
    status: "error",
    message,
  });
});

export default app;
