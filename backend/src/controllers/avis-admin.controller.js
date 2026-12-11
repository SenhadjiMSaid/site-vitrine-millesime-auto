import prisma from "../config/prisma.js";

export async function listerAvisAdmin(request, response) {
  try {
    const { page, limit } = request.adminAvisPagination;
    const where = request.query.statut ? { statut: request.query.statut } : {};
    const skip = (page - 1) * limit;

    const [avis, total] = await prisma.$transaction([
      prisma.avisClient.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.avisClient.count({ where }),
    ]);

    return response.status(200).json({
      avis,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[admin/avis] Échec de la récupération des avis.", error);
    return response.status(500).json({
      message: "Les avis ne peuvent pas être récupérés pour le moment.",
    });
  }
}

export async function modifierStatutAvisAdmin(request, response) {
  try {
    const id = request.adminAvisId;
    const statut = request.body.statut;
    const avis = await prisma.avisClient.findUnique({ where: { id } });

    if (!avis) {
      return response.status(404).json({ message: "Avis introuvable." });
    }

    const avisMisAJour = await prisma.avisClient.update({
      where: { id },
      data: {
        statut,
        refuseAt: statut === "REFUSE" ? new Date() : null,
      },
    });

    return response.status(200).json({
      message: "Statut de l'avis mis à jour.",
      avis: avisMisAJour,
    });
  } catch (error) {
    console.error("[admin/avis] Échec de la modification du statut.", error);
    return response.status(500).json({
      message: "Le statut de l'avis ne peut pas être modifié pour le moment.",
    });
  }
}
