import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const items = await (prisma as any).coachPortfolio.findMany({
      where: { coachId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(items);
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { title, description, imageUrl, category } = await req.json();
    if (!title) return new NextResponse("Title is required", { status: 400 });

    const item = await (prisma as any).coachPortfolio.create({
      data: {
        coachId: session.user.id,
        title,
        description: description || null,
        imageUrl: imageUrl || null,
        category: category || null,
      },
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Portfolio POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
