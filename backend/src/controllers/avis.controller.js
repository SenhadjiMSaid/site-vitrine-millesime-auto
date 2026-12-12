import prisma from "../config/prisma.js";

export async function soumettreAvis(request, response) {
  try {
    // Le validateur ne transmet que les champs autorisés ; le statut est
    // toujours imposé côté serveur et ne peut pas être choisi par le visiteur.
    await prisma.avisClient.create({
      data: {
        ...request.body,
        statut: "EN_ATTENTE",
      },
    });

    return response.status(201).json({
      message: "Votre avis a été soumis. Il sera publié après validation.",
    });
  } catch (error) {
    console.error("[avis] Échec de l'enregistrement de l'avis.", error);
    return response.status(500).json({
      message: "Votre avis ne peut pas être enregistré pour le moment.",
    });
  }
}

export async function listerAvisPublics(_request, response) {
  try {
    const avis = await prisma.avisClient.findMany({
      where: { statut: "APPROUVE" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        nom: true,
        prenom: true,
        lieu: true,
        typeAvis: true,
        commentaire: true,
        note: true,
        createdAt: true,
      },
    });

    return response.status(200).json({ avis });
  } catch (error) {
    console.error("[avis] Échec de la récupération des avis publics.", error);
    return response.status(500).json({
      message: "Les avis ne peuvent pas être récupérés pour le moment.",
    });
  }
}
