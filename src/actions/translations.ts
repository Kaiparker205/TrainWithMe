"use server";

import { prisma } from "@/lib/prisma";

import { initialTranslations } from "@/constants/translations";

export async function seedTranslations() {
  try {
    for (const item of initialTranslations) {
      await prisma.traduction.upsert({
        where: { key: item.key },
        update: {
          descEng: item.descEng,
          descFr: item.descFr,
          descAr: item.descAr,
        },
        create: item,
      });
    }
    return { success: true };
  } catch (error) {
    console.error("Seeding error:", error);
    return { success: false, error: "Failed to seed translations" };
  }
}

export async function getTraductions() {
  try {
    return await prisma.traduction.findMany({
      orderBy: { key: "asc" },
    });
  } catch (error) {
    console.error("Get translations error:", error);
    return [];
  }
}

export async function updateTraduction(id: string, data: { descEng?: string; descFr?: string; descAr?: string }) {
  try {
    const updated = await prisma.traduction.update({
      where: { id },
      data,
    });
    return { success: true, data: updated };
  } catch (error) {
    console.error("Update translation error:", error);
    return { success: false, error: "Failed to update translation" };
  }
}

export async function createTraduction(data: { key: string; descEng: string; descFr?: string; descAr?: string }) {
  try {
    const created = await prisma.traduction.create({
      data,
    });
    return { success: true, data: created };
  } catch (error) {
    console.error("Create translation error:", error);
    return { success: false, error: "Failed to create translation" };
  }
}

export async function deleteTraduction(id: string) {
  try {
    await prisma.traduction.delete({
      where: { id },
    });
    return { success: true };
  } catch (error) {
    console.error("Delete translation error:", error);
    return { success: false, error: "Failed to delete translation" };
  }
}
