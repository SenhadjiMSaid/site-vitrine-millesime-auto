import "dotenv/config";
import { Sequelize } from "sequelize";

const requiredEnvironmentVariables = [
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
];

function readDatabaseConfig() {
  const missingVariables = requiredEnvironmentVariables.filter(
    (variableName) => process.env[variableName] === undefined,
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Variables d'environnement MySQL manquantes : ${missingVariables.join(", ")}.`,
    );
  }

  const port = Number.parseInt(process.env.DB_PORT, 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT doit être un nombre entier compris entre 1 et 65535.");
  }

  return { port };
}

const sequelize = new Sequelize(
  process.env.DB_NAME ?? "",
  process.env.DB_USER ?? "",
  process.env.DB_PASSWORD ?? "",
  {
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number.parseInt(process.env.DB_PORT ?? "3306", 10),
    dialect: "mysql",
    logging: false,
  },
);

export { sequelize };
export default sequelize;

export async function connectDatabase() {
  try {
    readDatabaseConfig();
    await sequelize.authenticate();
    console.log("Connexion MySQL établie.");
  } catch (error) {
    if (error.message.startsWith("Variables d'environnement MySQL")
      || error.message.startsWith("DB_PORT doit")) {
      throw error;
    }

    await sequelize.close().catch(() => undefined);

    const connectionError = new Error(
      "Connexion MySQL impossible. Vérifiez le serveur, la base et les variables DB_*.",
      { cause: error },
    );
    connectionError.code = error?.code;
    throw connectionError;
  }
}
