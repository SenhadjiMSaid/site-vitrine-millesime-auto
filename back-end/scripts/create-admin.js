import "dotenv/config";
import argon2 from "argon2";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import prisma from "../src/config/prisma.js";

function demanderTexte(question) {
  const interfaceLecture = readline.createInterface({ input: stdin, output: stdout });

  return interfaceLecture.question(question).finally(() => interfaceLecture.close());
}

function demanderMotDePasse(question) {
  if (!stdin.isTTY || !stdout.isTTY) {
    return Promise.reject(new Error("La création du compte doit être exécutée dans un terminal interactif."));
  }

  return new Promise((resolve, reject) => {
    let motDePasse = "";

    const nettoyer = () => {
      stdin.removeListener("data", traiterTouche);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const traiterTouche = (caracteres) => {
      for (const caractere of caracteres) {
        if (caractere === "\u0003") {
          nettoyer();
          stdout.write("\n");
          reject(new Error("Opération interrompue."));
          return;
        }

        if (caractere === "\r" || caractere === "\n") {
          nettoyer();
          stdout.write("\n");
          resolve(motDePasse);
          return;
        }

        if (caractere === "\u007f" || caractere === "\b") {
          if (motDePasse.length > 0) {
            motDePasse = motDePasse.slice(0, -1);
            stdout.write("\b \b");
          }
          continue;
        }

        motDePasse += caractere;
        stdout.write("*");
      }
    };

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    stdin.on("data", traiterTouche);
  });
}

async function creerCompteAdministrateur() {
  try {
    const utilisateurExistant = await prisma.user.findFirst({
      select: { id: true },
    });

    if (utilisateurExistant) {
      console.error("Un compte administrateur existe déjà. Aucun nouveau compte n'a été créé.");
      return;
    }

    const identifiant = (await demanderTexte("Identifiant administrateur : ")).trim();

    if (!identifiant || identifiant.length > 254) {
      throw new Error("L'identifiant doit contenir entre 1 et 254 caractères.");
    }

    const motDePasse = await demanderMotDePasse("Mot de passe (12 caractères minimum) : ");
    const confirmation = await demanderMotDePasse("Confirmer le mot de passe : ");

    if (motDePasse.length < 12) {
      throw new Error("Le mot de passe doit contenir au moins 12 caractères.");
    }

    if (motDePasse !== confirmation) {
      throw new Error("Les mots de passe ne correspondent pas.");
    }

    const passwordHash = await argon2.hash(motDePasse, {
      type: argon2.argon2id,
    });

    await prisma.user.create({
      data: { identifiant, passwordHash },
    });

    console.log("Compte administrateur créé avec succès.");
  } catch (error) {
    if (error?.code === "P2002") {
      console.error("Un compte administrateur existe déjà. Aucun nouveau compte n'a été créé.");
      return;
    }

    console.error(error instanceof Error ? error.message : "La création du compte a échoué.");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

await creerCompteAdministrateur();
