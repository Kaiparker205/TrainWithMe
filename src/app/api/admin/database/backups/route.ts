import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { mysqlBin } from "@/lib/mysqlBin";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execAsync = promisify(exec);

const BACKUPS_DIR = path.join(process.cwd(), "backups");

function ensureBackupsDir() {
  if (!fs.existsSync(BACKUPS_DIR)) fs.mkdirSync(BACKUPS_DIR, { recursive: true });
}

async function isSuperAdmin(userId: string): Promise<boolean> {
  const role = await prisma.userRole.findFirst({ where: { userId, role: "SUPER_ADMIN" } });
  return !!role;
}

function parseDbUrl(url: string) {
  const match = url.match(/mysql:\/\/([^:@]*)(?::([^@]*))?@([^:\/]+):?(\d+)?\/(.+)/);
  if (!match) throw new Error("Cannot parse DATABASE_URL");
  return { user: match[1], password: match[2] ?? "", host: match[3], port: match[4] ?? "3306", database: match[5] };
}

// GET — list backups
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isSuperAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    ensureBackupsDir();

    const files = fs.readdirSync(BACKUPS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .map((filename) => {
        const stat = fs.statSync(path.join(BACKUPS_DIR, filename));
        return {
          filename,
          size: stat.size,
          createdAt: stat.birthtime.toISOString(),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json(files);
  } catch (error) {
    console.error("[DB_BACKUP_LIST]", error);
    return NextResponse.json({ error: "Failed to list backups" }, { status: 500 });
  }
}

// POST — create backup
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id || !(await isSuperAdmin(session.user.id))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    ensureBackupsDir();

    const db = parseDbUrl(process.env.DATABASE_URL!);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const filename = `backup_${timestamp}.sql`;
    const filepath = path.join(BACKUPS_DIR, filename);

    const passwordFlag = db.password ? `-p${db.password}` : "";
    const cmd = `${mysqlBin("mysqldump")} -h ${db.host} -P ${db.port} -u ${db.user} ${passwordFlag} --single-transaction --routines --triggers ${db.database}`;

    const { stdout } = await execAsync(cmd, { maxBuffer: 512 * 1024 * 1024 });
    fs.writeFileSync(filepath, stdout, "utf-8");

    const stat = fs.statSync(filepath);
    return NextResponse.json({
      filename,
      size: stat.size,
      createdAt: stat.birthtime.toISOString(),
    });
  } catch (error: any) {
    console.error("[DB_BACKUP_CREATE]", error);
    return NextResponse.json({ error: error?.message ?? "Failed to create backup" }, { status: 500 });
  }
}
