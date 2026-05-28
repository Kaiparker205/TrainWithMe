import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; exerciseId: string }> }
) {
  try {
    const { exerciseId } = await params;
    await prisma.planExercise.delete({ where: { id: exerciseId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Exercise DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
