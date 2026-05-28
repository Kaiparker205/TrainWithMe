import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/partners/[id] — accept or decline a partner request
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { status } = await req.json(); // "ACCEPTED" | "BLOCKED"

    const partnership = await prisma.trainingPartner.findUnique({ where: { id } });
    if (!partnership) return new NextResponse("Not found", { status: 404 });

    // Only the recipient (user2) can accept/decline
    if (partnership.user2Id !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const updated = await prisma.trainingPartner.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Partners PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE /api/partners/[id] — remove a partner
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;

    const partnership = await prisma.trainingPartner.findUnique({ where: { id } });
    if (!partnership) return new NextResponse("Not found", { status: 404 });

    if (partnership.user1Id !== session.user.id && partnership.user2Id !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    await prisma.trainingPartner.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Partners DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
