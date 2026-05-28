import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string, clientId: string }> }
) {
  try {
    const { id, clientId } = await params;

    const coachClient = await (prisma as any).coachClient.findUnique({
      where: {
        coachId_clientId: {
          coachId: id,
          clientId: clientId,
        }
      },
      include: {
        client: {
          include: {
            profile: true,
            progress: {
              orderBy: { recordedAt: "desc" },
              take: 20
            },
            workoutLogs: {
              orderBy: { loggedAt: "desc" },
              take: 10,
              include: { exercises: true }
            },
            foodEntries: {
              orderBy: { loggedAt: "desc" },
              take: 10
            }
          }
        },
        plan: {
          include: {
            exercises: {
              orderBy: { order: "asc" }
            }
          }
        },
        nutritionPlan: {
          include: {
            meals: {
              orderBy: { order: "asc" }
            }
          }
        }
      }
    });

    if (!coachClient) {
      return new NextResponse("Client not found for this coach", { status: 404 });
    }

    return NextResponse.json({ coachClient });
  } catch (error) {
    console.error("Client details GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string, clientId: string }> }
) {
  try {
    const { id, clientId } = await params;
    const body = await req.json();
    const { planId, nutritionPlanId, status } = body;

    const updated = await (prisma as any).coachClient.update({
      where: {
        coachId_clientId: { coachId: id, clientId },
      },
      data: {
        ...(planId !== undefined && { planId }),
        ...(nutritionPlanId !== undefined && { nutritionPlanId }),
        ...(status !== undefined && { status }),
      },
      include: {
        plan: { include: { exercises: { orderBy: { order: "asc" } } } },
        nutritionPlan: { include: { meals: { orderBy: { order: "asc" } } } },
      },
    });

    return NextResponse.json({ coachClient: updated });
  } catch (error) {
    console.error("Client PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
