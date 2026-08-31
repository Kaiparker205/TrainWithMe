import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPagePermissions } from "@/lib/pagePermissions";

// GET /api/page-permissions — page access map for the signed-in user's UI (menu + guard)
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const permissions = await getPagePermissions();

    return NextResponse.json(
      permissions.map((p) => ({ path: p.path, roles: p.roles }))
    );
  } catch (error) {
    console.error("[PAGE_PERMISSIONS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
