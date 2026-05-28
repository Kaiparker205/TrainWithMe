import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();

    const announcements = await prisma.systemAnnouncement.findMany({
      where: {
        isActive: true,
        OR: [
          // No time restriction — always show
          { startTime: null, endTime: null },
          // Started but no end — show after start
          { startTime: { lte: now }, endTime: null },
          // No start but has end — show until end
          { startTime: null, endTime: { gte: now } },
          // Within the window
          { startTime: { lte: now }, endTime: { gte: now } },
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        announcement_type: a.type,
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
