import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const videos = await prisma.trainingVideo.findMany({
      where: { userId: session.user.id },
      include: { analysis: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(videos);
  } catch (error) {
    console.error("Videos GET error:", error);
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
    const { title, videoUrl } = body;

    const video = await prisma.trainingVideo.create({
      data: {
        userId: session.user.id,
        title,
        videoUrl,
      },
    });

    return NextResponse.json(video);
  } catch (error) {
    console.error("Video POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
