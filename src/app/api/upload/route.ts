import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

const ALLOWED_PREFIXES = [
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/wav",
  "video/mp4", "video/webm", "video/quicktime",
  "application/pdf", "application/zip",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain", "text/csv",
];
const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

function isAllowedType(type: string) {
  return ALLOWED_PREFIXES.some((p) => type === p || type.startsWith(p + ";"));
}

// Store uploads OUTSIDE the project root so Turbopack's file watcher
// doesn't pick up new files and trigger infinite recompilation.
function getUploadDir() {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR;
  // Sibling directory next to the project root
  return join(process.cwd(), "..", ".trainproject-uploads");
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) return new NextResponse("No file provided", { status: 400 });
    if (!isAllowedType(file.type)) {
      return new NextResponse("Unsupported file type", { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return new NextResponse("File exceeds 50 MB limit", { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadDir = getUploadDir();
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, filename), buffer);

    return NextResponse.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error("Upload error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
