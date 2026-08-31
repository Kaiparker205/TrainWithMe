import { prisma } from "@/lib/prisma";
import { ALL_APP_ROLES, DEFAULT_PAGE_PERMISSIONS } from "@/constants/pagePermissions";

// Returns all page permissions, backfilling any default rows that are
// missing (first run, or new defaults added in a later release).
export async function getPagePermissions() {
  const existing = await prisma.pagePermission.findMany({
    orderBy: { path: "asc" },
  });
  const known = new Set(existing.map((p) => p.path));
  const missing = DEFAULT_PAGE_PERMISSIONS.filter((p) => !known.has(p.path));
  if (missing.length === 0) return existing;

  await prisma.pagePermission.createMany({
    data: missing.map((p) => ({
      path: p.path,
      label: p.label,
      roles: p.roles ?? [...ALL_APP_ROLES],
    })),
  });
  return prisma.pagePermission.findMany({ orderBy: { path: "asc" } });
}
