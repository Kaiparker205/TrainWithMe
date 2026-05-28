import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { status, scheduledAt, duration, notes } = await req.json();

    const booking = await prisma.coachBooking.update({
      where: { id, coachId: session.user.id },
      data: {
        ...(status      && { status }),
        ...(scheduledAt && { scheduledAt: new Date(scheduledAt) }),
        ...(duration    && { duration: Number(duration) }),
        ...(notes !== undefined && { notes: notes || null }),
      },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
      },
    });
    return NextResponse.json(booking);
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    await prisma.coachBooking.delete({ where: { id, coachId: session.user.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}
