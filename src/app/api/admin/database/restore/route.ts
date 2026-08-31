import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { mysqlBin } from "@/lib/mysqlBin";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import os from "os";

const execAsync = promisify(exec);
const BACKUPS_DIR = path.join(process.cwd(), "backups");

async function isSuperAdmin(userId: string): Promise<boolean> {
  const role = await prisma.userRole.findFirst({ where: { userId, role: "SUPER_ADMIN" } });
  return !!role;
}

function parseDbUrl(url: string) {
  const match = url.match(/mysql:\/\/([^:@]*)(?::([^@]*))?@([^:\/]+):?(\d+)?\/(.+)/);
  if (!match) throw new Error("Cannot parse DATABASE_URL");
  return { user: match[1], password: match[2] ?? "", host: match[3], port: match[4] ?? "3306", database: match[5] };
}

async function runRestore(sqlPath: string) {
  const db = parseDbUrl(process.env.DATABASE_URL!);
  const passwordFlag = db.password ? `-p${db.password}` : "";
  const cmd = `${mysqlBin("mysql")} -h ${db.host} -P ${db.port} -u ${db.user} ${passwordFlag} ${db.database} < "${sqlPath}"`;
  await execAsync(cmd, { maxBuffer: 512 * 1024 * 1024, shell: "cmd.exe" });
}

// POST — restore from existing backup filename OR uploaded file
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isSuperAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      // Restore from an existing backup file
      const { filename } = await req.json();
      if (!filename || typeof filename !== "string" || !filename.endsWith(".sql")) {
        return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
      }

      const filepath = path.resolve(BACKUPS_DIR, filename);
      if (!filepath.startsWith(BACKUPS_DIR + path.sep) || !fs.existsSync(filepath)) {
        return NextResponse.json({ error: "Backup not found" }, { status: 404 });
      }

      await runRestore(filepath);
      return NextResponse.json({ success: true });
    }

    if (contentType.includes("multipart/form-data")) {
      // Restore from uploaded SQL file
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

      const arrayBuffer = await file.arrayBuffer();
      const tempPath = path.join(os.tmpdir(), `restore_${Date.now()}.sql`);
      fs.writeFileSync(tempPath, Buffer.from(arrayBuffer));

      try {
        await runRestore(tempPath);
      } finally {
        fs.unlinkSync(tempPath);
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported content type" }, { status: 415 });
  } catch (error: any) {
    console.error("[DB_RESTORE]", error);
    return NextResponse.json({ error: error?.message ?? "Restore failed" }, { status: 500 });
  }
}
