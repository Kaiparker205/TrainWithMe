import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");

    const locations = await prisma.trainingLocation.findMany({
      where: category ? { category } : {},
      orderBy: { rating: "desc" },
      take: 100,
    });

    return NextResponse.json(locations);
  } catch (error) {
    console.error("Locations GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, description, category, latitude, longitude, address } = body;

    const location = await prisma.trainingLocation.create({
      data: {
        name,
        description,
        category,
        latitude,
        longitude,
        address,
      },
    });

    return NextResponse.json(location);
  } catch (error) {
    console.error("Location POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
