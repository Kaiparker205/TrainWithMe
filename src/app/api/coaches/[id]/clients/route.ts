import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const coachClients = await (prisma as any).coachClient.findMany({
      where: { coachId: id },
      include: {
        client: {
          include: {
            profile: true,
          }
        },
        plan: true,
        nutritionPlan: true,
      },
      orderBy: { createdAt: "desc" }
    });

    const formattedClients = coachClients.map((cc: any) => ({
      id: cc.clientId,
      coachClientId: cc.id,
      name: cc.client.profile?.name || cc.client.name || "Unknown Athlete",
      email: cc.client.email,
      avatarUrl: cc.client.profile?.avatarUrl,
      fitnessLevel: cc.client.profile?.fitnessLevel,
      status: cc.status,
      joinedAt: cc.createdAt,
      planTitle: cc.plan?.title || null,
      nutritionPlanTitle: cc.nutritionPlan?.title || null,
    }));

    return NextResponse.json(formattedClients);
  } catch (error) {
    console.error("Coach clients GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
