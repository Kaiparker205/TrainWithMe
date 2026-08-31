import { NextResponse } from "next/server";
import { requirePageRole } from "@/lib/requirePageRole";
import { getAdminAnalytics } from "@/lib/adminAnalytics";

export async function GET(request: Request) {
  try {
    const guard = await requirePageRole("/admin/analytics");
    if (guard.error) return guard.error;

    const { searchParams } = new URL(request.url);
    const days = Math.min(Math.max(parseInt(searchParams.get("days") ?? "30"), 1), 365);

    const analytics = await getAdminAnalytics(days);
    return NextResponse.json(analytics);
  } catch (error) {
    console.error("[ADMIN_ANALYTICS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
