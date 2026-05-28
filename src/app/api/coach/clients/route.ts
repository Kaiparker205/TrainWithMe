import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const clients = await prisma.coachClient.findMany({
      where: { coachId: session.user.id },
      include: {
        client: {
          include: { profile: { include: { rank: true } } }
        },
        plan: true,
      },
    });

    return NextResponse.json(clients);
  } catch (error) {
    console.error("Coach Clients GET error:", error);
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
    const { clientId, planId } = body;

    const membership = await prisma.coachClient.create({
      data: {
        coachId: session.user.id,
        clientId,
        planId,
        status: "ACTIVE",
      },
    });

    return NextResponse.json(membership);
  } catch (error) {
    console.error("Coach Client POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
