import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const ranks = await prisma.rank.findMany({
      orderBy: { minLevel: "asc" },
    });
    return NextResponse.json(ranks);
  } catch (error) {
    console.error("Ranks GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
