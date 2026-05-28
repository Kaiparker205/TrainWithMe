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

export async function GET() {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const rates = await prisma.exchangeRate.findMany({
      orderBy: { currency: "asc" },
    });

    return NextResponse.json(rates);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { currency, rate } = await req.json();
    if (!currency || rate === undefined) {
      return new NextResponse("currency and rate are required", { status: 400 });
    }

    const record = await prisma.exchangeRate.upsert({
      where: { currency },
      update: { rate: Number(rate) },
      create: { currency, rate: Number(rate) },
    });

    return NextResponse.json(record);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
