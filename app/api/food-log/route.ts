import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const entries = await prisma.foodEntry.findMany({
    where: { userId: session.user.id },
    orderBy: { loggedAt: "desc" },
    take: 100,
  });

  return NextResponse.json(entries);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { name, mealTime, calories, protein, carbs, fats, notes, loggedAt } = await req.json();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const entry = await prisma.foodEntry.create({
    data: {
      userId: session.user.id,
      name,
      mealTime: mealTime || null,
      calories: calories ? parseInt(calories) : null,
      protein: protein ? parseFloat(protein) : null,
      carbs: carbs ? parseFloat(carbs) : null,
      fats: fats ? parseFloat(fats) : null,
      notes: notes || null,
      loggedAt: loggedAt ? new Date(loggedAt) : new Date(),
    },
  });

  return NextResponse.json(entry);
}
