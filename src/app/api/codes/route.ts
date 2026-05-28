import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// GET /api/codes?type=SPORT&parentType=FITNESS&category=...&exploitable=true
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type        = searchParams.get("type")        ?? undefined;
    const parentType  = searchParams.get("parentType")  ?? undefined;
    const category    = searchParams.get("category")    ?? undefined;
    const exploitable = searchParams.get("exploitable");

    const codes = await prisma.code.findMany({
      where: {
        ...(type        && { type }),
        ...(parentType  && { parentType }),
        ...(category    && { category }),
        ...(exploitable !== null && { exploitable: exploitable === "true" }),
      },
      orderBy: [{ type: "asc" }, { order: "asc" }, { id: "asc" }],
    });

    return NextResponse.json(codes);
  } catch (error) {
    console.error("Codes GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/codes  — admin only
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const {
      type,
      arabicDescription,
      frenchDescription,
      englishDescription,
      category,
      parentType,
      order,
      exploitable = true,
    } = body;

    if (!type || !arabicDescription || !frenchDescription || !englishDescription) {
      return NextResponse.json(
        { error: "type, arabicDescription, frenchDescription and englishDescription are required" },
        { status: 400 }
      );
    }

    const code = await prisma.code.create({
      data: {
        type,
        arabicDescription,
        frenchDescription,
        englishDescription,
        category: category ?? null,
        parentType: parentType ?? null,
        order: order ?? null,
        exploitable,
      },
    });

    return NextResponse.json(code, { status: 201 });
  } catch (error) {
    console.error("Codes POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
