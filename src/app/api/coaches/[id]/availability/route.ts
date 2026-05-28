import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const bookings = await (prisma as any).coachBooking.findMany({
      where: { coachId: id },
      orderBy: { scheduledAt: "desc" },
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Coach availability GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
