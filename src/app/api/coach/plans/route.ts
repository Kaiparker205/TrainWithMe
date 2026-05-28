import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const plans = await prisma.trainingPlan.findMany({
      where: { coachId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(plans);
  } catch (error) {
    console.error("Coach Plans GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { title, description } = body;

    const plan = await prisma.trainingPlan.create({
      data: {
        title,
        description,
        coachId: session.user.id,
      },
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Coach Plan POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
