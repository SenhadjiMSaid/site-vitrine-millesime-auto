import { jwtVerify } from "jose";
import prisma from "../config/prisma.js";
import { getAuthConfiguration } from "../config/auth.js";

export async function requireAdmin(request, response, next) {
  try {
    const configuration = getAuthConfiguration();
    const token = request.cookies?.[configuration.cookieName];

    if (!token) {
      return response.status(401).json({ message: "Authentification requise." });
    }

    const { payload } = await jwtVerify(token, configuration.secret, {
      issuer: configuration.issuer,
      audience: configuration.audience,
    });

    const userId = Number.parseInt(payload.sub ?? "", 10);

    if (!Number.isInteger(userId) || userId < 1) {
      return response.status(401).json({ message: "Session administrateur invalide." });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, identifiant: true },
    });

    if (!user) {
      return response.status(401).json({ message: "Session administrateur invalide." });
    }

    request.authUser = user;
    return next();
  } catch (error) {
    if (error?.code === "ERR_JWT_EXPIRED" || error?.code === "ERR_JWS_INVALID" || error?.code === "ERR_JWT_CLAIM_VALIDATION_FAILED") {
      return response.status(401).json({ message: "Session administrateur invalide ou expirée." });
    }

    console.error("[auth] Échec de la vérification de session.", error);
    return response.status(401).json({ message: "Authentification indisponible." });
  }
}
