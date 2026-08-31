import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

const BACKUPS_DIR = path.join(process.cwd(), "backups");

async function isSuperAdmin(userId: string): Promise<boolean> {
  const role = await prisma.userRole.findFirst({ where: { userId, role: "SUPER_ADMIN" } });
  return !!role;
}

function safePath(filename: string): string | null {
  // Prevent path traversal
  const resolved = path.resolve(BACKUPS_DIR, filename);
  if (!resolved.startsWith(BACKUPS_DIR + path.sep) && resolved !== BACKUPS_DIR) return null;
  if (!filename.endsWith(".sql")) return null;
  return resolved;
}

// GET — download backup file
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isSuperAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { filename } = await params;
    const filepath = safePath(filename);
    if (!filepath || !fs.existsSync(filepath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filepath);
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(fileBuffer.length),
      },
    });
  } catch (error) {
    console.error("[DB_BACKUP_DOWNLOAD]", error);
    return NextResponse.json({ error: "Failed to download backup" }, { status: 500 });
  }
}

// DELETE — delete backup file
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isSuperAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { filename } = await params;
    const filepath = safePath(filename);
    if (!filepath || !fs.existsSync(filepath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    fs.unlinkSync(filepath);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DB_BACKUP_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete backup" }, { status: 500 });
  }
}
