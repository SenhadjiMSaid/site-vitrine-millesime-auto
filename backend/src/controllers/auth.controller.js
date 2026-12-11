import argon2 from "argon2";
import { SignJWT } from "jose";
import prisma from "../config/prisma.js";
import { getAuthConfiguration, getAuthCookieOptions } from "../config/auth.js";

export async function connecterAdministrateur(request, response) {
  const { identifiant, password } = request.authCredentials;

  try {
    const configuration = getAuthConfiguration();
    const user = await prisma.user.findUnique({ where: { identifiant } });

    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      return response.status(401).json({ message: "Identifiant ou mot de passe incorrect." });
    }

    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(String(user.id))
      .setIssuer(configuration.issuer)
      .setAudience(configuration.audience)
      .setIssuedAt()
      .setExpirationTime(configuration.expiresIn)
      .sign(configuration.secret);

    response.cookie(configuration.cookieName, token, getAuthCookieOptions(configuration));

    return response.status(200).json({
      message: "Connexion réussie.",
      user: { id: user.id, identifiant: user.identifiant },
    });
  } catch (error) {
    console.error("[auth] Échec de la connexion administrateur.", error);
    return response.status(500).json({ message: "La connexion est momentanément indisponible." });
  }
}

export function deconnecterAdministrateur(_request, response) {
  const configuration = getAuthConfiguration();

  response.clearCookie(
    configuration.cookieName,
    getAuthCookieOptions(configuration, false),
  );

  return response.status(200).json({ message: "Déconnexion réussie." });
}

export function obtenirSessionAdministrateur(request, response) {
  return response.status(200).json({ user: request.authUser });
}
