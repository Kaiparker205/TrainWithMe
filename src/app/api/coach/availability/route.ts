import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const bookings = await prisma.coachBooking.findMany({
      where: { coachId: session.user.id },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
      },
      orderBy: { scheduledAt: "asc" },
    });
    return NextResponse.json(bookings);
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { clientId, scheduledAt, duration, notes } = await req.json();
    if (!scheduledAt) return new NextResponse("scheduledAt is required", { status: 400 });

    // clientId defaults to coach themselves if not provided
    const userId = clientId || session.user.id;

    const booking = await prisma.coachBooking.create({
      data: {
        coachId: session.user.id,
        userId,
        scheduledAt: new Date(scheduledAt),
        duration: duration ? Number(duration) : 60,
        notes: notes || null,
        status: "PENDING",
      },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
      },
    });
    return NextResponse.json(booking);
  } catch (error) {
    console.error("Availability POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
