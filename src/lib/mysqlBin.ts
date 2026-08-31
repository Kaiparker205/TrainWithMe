import fs from "fs";
import path from "path";

const resolved = new Map<string, string>();

function findInDir(dir: string, exe: string): string | null {
  const full = path.join(dir, exe);
  return fs.existsSync(full) ? full : null;
}

// Windows installs that don't put the MySQL client tools on PATH
function discover(exe: string): string | null {
  const candidates: string[] = ["C:\\xampp\\mysql\\bin"];

  // Versioned folders: Laragon, WAMP, Program Files
  const versionedRoots: { root: string; sub: string }[] = [
    { root: "C:\\laragon\\bin\\mysql", sub: "bin" },
    { root: "C:\\wamp64\\bin\\mysql", sub: "bin" },
    { root: "C:\\Program Files\\MySQL", sub: "bin" },
    { root: "C:\\Program Files\\MariaDB", sub: "bin" },
  ];
  for (const { root, sub } of versionedRoots) {
    try {
      for (const entry of fs.readdirSync(root)) {
        candidates.push(path.join(root, entry, sub));
      }
    } catch {
      // root doesn't exist — skip
    }
  }

  for (const dir of candidates) {
    const hit = findInDir(dir, exe);
    if (hit) return hit;
  }
  return null;
}

/**
 * Resolves a MySQL client binary ("mysqldump" | "mysql") to a shell-ready,
 * quoted command. Priority: MYSQL_BIN_DIR env var → common Windows install
 * locations → bare name (PATH).
 */
export function mysqlBin(name: "mysqldump" | "mysql"): string {
  const cached = resolved.get(name);
  if (cached) return cached;

  const exe = process.platform === "win32" ? `${name}.exe` : name;
  let result: string = name;

  if (process.env.MYSQL_BIN_DIR) {
    result = `"${path.join(process.env.MYSQL_BIN_DIR, exe)}"`;
  } else if (process.platform === "win32") {
    const found = discover(exe);
    if (found) result = `"${found}"`;
  }

  resolved.set(name, result);
  return result;
}
