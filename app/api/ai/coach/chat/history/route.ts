import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const messages = await prisma.aICoachMessage.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    return NextResponse.json(
      messages.map((m) => ({
        id: m.id,
        role: m.role.toLowerCase() as "user" | "assistant",
        content: m.content,
      }))
    );
  } catch (error) {
    console.error("Chat history GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    await prisma.aICoachMessage.deleteMany({
      where: { userId: session.user.id },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Chat history DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
