import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// GET /api/codes/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const code = await prisma.code.findUnique({ where: { id: parseInt(id) } });
    if (!code) return new NextResponse("Not Found", { status: 404 });
    return NextResponse.json(code);
  } catch (error) {
    console.error("Code GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// PATCH /api/codes/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const code = await prisma.code.update({
      where: { id: parseInt(id) },
      data: {
        ...(body.type               !== undefined && { type: body.type }),
        ...(body.arabicDescription  !== undefined && { arabicDescription: body.arabicDescription }),
        ...(body.frenchDescription  !== undefined && { frenchDescription: body.frenchDescription }),
        ...(body.englishDescription !== undefined && { englishDescription: body.englishDescription }),
        ...(body.category           !== undefined && { category: body.category }),
        ...(body.parentType         !== undefined && { parentType: body.parentType }),
        ...(body.order              !== undefined && { order: body.order }),
        ...(body.exploitable        !== undefined && { exploitable: body.exploitable }),
      },
    });

    return NextResponse.json(code);
  } catch (error) {
    console.error("Code PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE /api/codes/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    await prisma.code.delete({ where: { id: parseInt(id) } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Code DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
