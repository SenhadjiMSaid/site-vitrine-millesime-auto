const DUREE_SESSION_MS = 2 * 60 * 60 * 1000;
const ISSUER = "millesime-auto-api";
const AUDIENCE = "millesime-auto-admin";

function lireSameSite() {
  const sameSite = (process.env.AUTH_COOKIE_SAMESITE ?? "lax").trim().toLowerCase();

  if (!["strict", "lax", "none"].includes(sameSite)) {
    throw new Error("AUTH_COOKIE_SAMESITE doit valoir strict, lax ou none.");
  }

  if (sameSite === "none" && process.env.NODE_ENV === "production" && process.env.AUTH_COOKIE_SECURE !== "true") {
    throw new Error("AUTH_COOKIE_SECURE doit être true avec SameSite none en production.");
  }

  return sameSite;
}

export function getAuthConfiguration() {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET doit être configuré avec au moins 32 caractères.");
  }

  return {
    secret: new TextEncoder().encode(secret),
    expiresIn: process.env.JWT_EXPIRES_IN?.trim() || "2h",
    cookieName: process.env.AUTH_COOKIE_NAME?.trim() || "millesime_admin_token",
    cookieSameSite: lireSameSite(),
    cookieSecure: process.env.NODE_ENV === "production" || process.env.AUTH_COOKIE_SECURE === "true",
    issuer: ISSUER,
    audience: AUDIENCE,
  };
}

export function assertAuthConfiguration() {
  try {
    getAuthConfiguration();
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      throw error;
    }

    console.warn(`[auth] ${error.message} L'authentification reste indisponible en développement.`);
  }
}

export function getAuthCookieOptions(configuration, includeMaxAge = true) {
  return {
    httpOnly: true,
    secure: configuration.cookieSecure,
    sameSite: configuration.cookieSameSite,
    path: "/",
    ...(includeMaxAge ? { maxAge: DUREE_SESSION_MS } : {}),
  };
}
