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
  const entry = await prisma.foodEntry.findUnique({ where: { id } });
  if (!entry || entry.userId !== session.user.id)
    return new NextResponse("Not found", { status: 404 });

  await prisma.foodEntry.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
