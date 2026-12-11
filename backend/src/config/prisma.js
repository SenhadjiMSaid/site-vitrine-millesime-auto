import { PrismaClient } from "@prisma/client";

// Une seule instance Prisma est partagée par toute l'application.
const prisma =
  globalThis.__millesimeAutoPrisma ??
  new PrismaClient({
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__millesimeAutoPrisma = prisma;
}

export async function connectPrisma() {
  await prisma.$connect();
  console.log("Connexion Prisma PostgreSQL établie.");
}

export async function disconnectPrisma() {
  await prisma.$disconnect();
}

export default prisma;
