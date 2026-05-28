import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function isAdmin(userId: string): Promise<boolean> {
  const userRole = await prisma.userRole.findFirst({
    where: { userId, role: "SUPER_ADMIN" },
  });
  return !!userRole;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { is_active, start_time, end_time } = body;

    const updated = await prisma.systemAnnouncement.update({
      where: { id: params.id },
      data: {
        ...(is_active !== undefined && { isActive: is_active }),
        ...(start_time !== undefined && { startTime: start_time ? new Date(start_time) : null }),
        ...(end_time !== undefined && { endTime: end_time ? new Date(end_time) : null }),
      },
    });

    return NextResponse.json({ id: updated.id, is_active: updated.isActive });
  } catch (error) {
    console.error("Error updating announcement:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.systemAnnouncement.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting announcement:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
