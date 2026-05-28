import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const role = await prisma.userRole.findFirst({
    where: { userId: session.user.id, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
  });
  return role ? session.user.id : null;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { id } = await params;
    const { rate } = await req.json();

    const record = await prisma.exchangeRate.update({
      where: { id },
      data: { rate: Number(rate) },
    });

    return NextResponse.json(record);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { id } = await params;
    await prisma.exchangeRate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
