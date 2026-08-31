import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

function getUploadDir() {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR;
  return join(process.cwd(), "..", ".trainproject-uploads");
}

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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string | null) ?? null;

    if (!file) return new NextResponse("No video file provided", { status: 400 });
    if (!ALLOWED_VIDEO_TYPES.some((tp) => file.type === tp || file.type.startsWith(tp + ";"))) {
      return new NextResponse("Unsupported video format (use MP4, WebM or MOV)", { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return new NextResponse("Video exceeds 50 MB limit", { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "mp4";
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadDir = getUploadDir();
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, filename), buffer);

    const video = await prisma.trainingVideo.create({
      data: {
        userId: session.user.id,
        title: title || file.name,
        videoUrl: `/uploads/${filename}`,
      },
    });

    return NextResponse.json(video);
  } catch (error) {
    console.error("Video POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
