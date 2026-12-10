import "dotenv/config";
import app from "./app.js";
import { assertAuthConfiguration } from "./config/auth.js";
import { connectPrisma } from "./config/prisma.js";
import { demarrerNettoyageAvis } from "./jobs/avis-cleanup.job.js";

const port = Number.parseInt(process.env.PORT ?? "4000", 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT doit être un nombre entier compris entre 1 et 65535.");
}

async function startServer() {
  try {
    assertAuthConfiguration();
  } catch (error) {
    console.error(`[auth] ${error.message}`);
    process.exitCode = 1;
    return;
  }

  try {
    await connectPrisma();
  } catch (error) {
    console.error(`[database] ${error.message}`);
    process.exitCode = 1;
    return;
  }

  demarrerNettoyageAvis();

  app.listen(port, () => {
    console.log(`Millesime Auto API démarrée sur http://localhost:${port}`);
  });
}

startServer();
