import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const log = await prisma.workoutLog.findUnique({ where: { id } });
  if (!log || log.userId !== session.user.id)
    return new NextResponse("Not found", { status: 404 });

  await prisma.workoutLog.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
