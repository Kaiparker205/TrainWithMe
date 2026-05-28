import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const guildId = searchParams.get("guildId");

    const events = await prisma.guildEvent.findMany({
      where: guildId ? { guildId } : {},
      include: {
        guild: true,
        _count: {
          select: { participants: true }
        }
      },
      orderBy: { startTime: "asc" },
    });

    return NextResponse.json(events);
  } catch (error) {
    console.error("Guild Events GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    // Accept both camelCase and snake_case field names from the frontend
    const guildId    = body.guildId    ?? body.guild_id;
    const title      = body.title;
    const description = body.description ?? null;
    const location   = body.location   ?? null;
    const startTime  = body.startTime  ?? body.start_date;
    const endTime    = body.endTime    ?? body.end_date    ?? null;

    if (!guildId || !title || !startTime) {
      return new NextResponse("guildId, title and startTime are required", { status: 400 });
    }

    const parsedStart = new Date(startTime);
    if (isNaN(parsedStart.getTime())) {
      return new NextResponse("Invalid startTime value", { status: 400 });
    }

    const event = await prisma.guildEvent.create({
      data: {
        guildId,
        title,
        description,
        location,
        startTime: parsedStart,
        endTime: endTime ? new Date(endTime) : null,
      },
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error("Guild Event POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
