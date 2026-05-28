import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const coaches = await prisma.profile.findMany({
      where: {
        isCoach: true,
        // Assuming location fields exist in Profile based on hook
      },
    });

    return NextResponse.json(coaches);
  } catch (error) {
    console.error("Nearby Coaches GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
