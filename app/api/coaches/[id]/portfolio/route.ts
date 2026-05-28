import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const portfolio = await (prisma as any).coachPortfolio.findMany({
      where: { coachId: id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(portfolio);
  } catch (error) {
    console.error("Coach portfolio GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
