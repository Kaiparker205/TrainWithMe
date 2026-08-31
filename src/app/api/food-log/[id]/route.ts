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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const entry = await prisma.foodEntry.findUnique({ where: { id } });
  if (!entry || entry.userId !== session.user.id)
    return new NextResponse("Not found", { status: 404 });

  const body = await req.json();
  const { name, mealTime, calories, protein, carbs, fats, notes } = body as {
    name?: string; mealTime?: string | null;
    calories?: number | string | null; protein?: number | string | null;
    carbs?: number | string | null; fats?: number | string | null;
    notes?: string | null;
  };

  const updated = await prisma.foodEntry.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(mealTime !== undefined ? { mealTime } : {}),
      ...(calories !== undefined ? { calories: calories === null || calories === "" ? null : Number(calories) } : {}),
      ...(protein !== undefined ? { protein: protein === null || protein === "" ? null : Number(protein) } : {}),
      ...(carbs !== undefined ? { carbs: carbs === null || carbs === "" ? null : Number(carbs) } : {}),
      ...(fats !== undefined ? { fats: fats === null || fats === "" ? null : Number(fats) } : {}),
      ...(notes !== undefined ? { notes } : {}),
    },
  });

  return NextResponse.json(updated);
}
