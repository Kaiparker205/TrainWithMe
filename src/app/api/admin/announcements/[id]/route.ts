import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const guard = await requirePageRole("/admin/announcements");
    if (guard.error) return guard.error;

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
    const guard = await requirePageRole("/admin/announcements");
    if (guard.error) return guard.error;

    await prisma.systemAnnouncement.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting announcement:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
