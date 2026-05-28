import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const specialty = searchParams.get("specialty");
    const search = searchParams.get("search");

    const coaches = await prisma.profile.findMany({
      where: {
        isCoach: true,
        AND: [
          specialty ? {
            specialties: {
              path: "$",
              string_contains: specialty
            }
          } : {},
          search ? {
            OR: [
              { name: { contains: search } },
              { bio: { contains: search } }
            ]
          } : {}
        ]
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(coaches);
  } catch (error) {
    console.error("Coaches GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
