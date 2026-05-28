import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const achievements = await prisma.achievement.findMany();
    
    // Sort logic from original Supabase query (common, rare, epic, legendary)
    const rarityWeight: Record<string, number> = {
      common: 1,
      rare: 2,
      epic: 3,
      legendary: 4,
    };

    const sortedAchievements = achievements.sort((a, b) => {
      const weightA = rarityWeight[(a.rarity || "").toLowerCase()] || 1;
      const weightB = rarityWeight[(b.rarity || "").toLowerCase()] || 1;
      
      if (weightA !== weightB) {
        return weightA - weightB;
      }
      
      return (a.requirement_value || 0) - (b.requirement_value || 0);
    });

    return NextResponse.json(sortedAchievements);
  } catch (error) {
    console.error("[ACHIEVEMENTS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
