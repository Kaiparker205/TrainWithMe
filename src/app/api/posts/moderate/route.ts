import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

const VALID_STATUSES = ["approved", "flagged", "rejected"];

// POST /api/posts/moderate — set moderation status on posts
// (roles granted the /admin/moderation page in the access matrix)
export async function POST(req: Request) {
  try {
    const guard = await requirePageRole("/admin/moderation");
    if (guard.error) return guard.error;

    const { ids, status } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 });
    }
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `status must be one of: ${VALID_STATUSES.join(", ")}` },
        { status: 400 }
      );
    }

    const result = await prisma.communityPost.updateMany({
      where: { id: { in: ids } },
      data: { moderationStatus: status },
    });

    return NextResponse.json({ updated: result.count, status });
  } catch (error) {
    console.error("[POSTS_MODERATE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
