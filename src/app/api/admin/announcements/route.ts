import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

export async function GET() {
  try {
    const guard = await requirePageRole("/admin/announcements");
    if (guard.error) return guard.error;

    const announcements = await prisma.systemAnnouncement.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        announcement_type: a.type,
        is_active: a.isActive,
        start_time: a.startTime?.toISOString() ?? null,
        end_time: a.endTime?.toISOString() ?? null,
        created_at: a.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requirePageRole("/admin/announcements");
    if (guard.error) return guard.error;

    const body = await req.json();
    const { title, content, announcement_type, is_active, start_time, end_time } = body;

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }

    const announcement = await prisma.systemAnnouncement.create({
      data: {
        title,
        content,
        type: announcement_type ?? "info",
        isActive: is_active ?? true,
        startTime: start_time ? new Date(start_time) : null,
        endTime: end_time ? new Date(end_time) : null,
      },
    });

    return NextResponse.json({
      id: announcement.id,
      title: announcement.title,
      content: announcement.content,
      announcement_type: announcement.type,
      is_active: announcement.isActive,
      start_time: announcement.startTime?.toISOString() ?? null,
      end_time: announcement.endTime?.toISOString() ?? null,
      created_at: announcement.createdAt.toISOString(),
    });
  } catch (error) {
    console.error("Error creating announcement:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
