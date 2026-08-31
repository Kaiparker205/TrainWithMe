import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

// POST /api/posts/bulk-delete — delete posts in bulk
// (roles granted the /admin/moderation page in the access matrix)
export async function POST(req: Request) {
  try {
    const guard = await requirePageRole("/admin/moderation");
    if (guard.error) return guard.error;

    const { ids } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 });
    }

    // Likes and comments cascade via the schema
    const result = await prisma.communityPost.deleteMany({
      where: { id: { in: ids } },
    });

    return NextResponse.json({ deleted: result.count });
  } catch (error) {
    console.error("[POSTS_BULK_DELETE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
