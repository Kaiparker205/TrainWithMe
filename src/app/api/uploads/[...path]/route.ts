import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join, extname, resolve } from "path";
import { existsSync } from "fs";

function getUploadDir() {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR;
  return join(process.cwd(), "..", ".trainproject-uploads");
}

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".jfif": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
  ".webm": "video/webm", ".mp4": "video/mp4", ".mov": "video/quicktime",
  ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav",
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  const filename = segments.join("/");

  // Prevent path traversal
  const uploadDir = getUploadDir();
  const filePath = resolve(join(uploadDir, filename));
  if (!filePath.startsWith(resolve(uploadDir))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Also check the legacy public/uploads location for backwards compat
  const publicPath = resolve(join(process.cwd(), "public", "uploads", filename));

  let targetPath: string | null = null;
  if (existsSync(filePath)) {
    targetPath = filePath;
  } else if (existsSync(publicPath)) {
    targetPath = publicPath;
  }

  if (!targetPath) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const ext = extname(filename).toLowerCase();
  const contentType = MIME[ext] ?? "application/octet-stream";

  const data = await readFile(targetPath);
  return new NextResponse(data, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
