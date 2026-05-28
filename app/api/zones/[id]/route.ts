import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const zone = await (prisma as any).sportZone.findUnique({
      where: { id },
      include: {
        _count: {
          select: { members: true }
        }
      }
    });

    if (!zone) {
      return new NextResponse("Zone not found", { status: 404 });
    }

    const formattedZone = {
      ...zone,
      member_count: zone._count.members,
    };

    return NextResponse.json(formattedZone);
  } catch (error) {
    console.error("Zone GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const json = await req.json();
    const { name, description, iconUrl, category, latitude, longitude, address } = json;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const zone = await (prisma as any).sportZone.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(iconUrl !== undefined && { iconUrl }),
        ...(category !== undefined && { category }),
        ...(latitude !== undefined && { latitude }),
        ...(longitude !== undefined && { longitude }),
        ...(address !== undefined && { address }),
      },
    });

    return NextResponse.json(zone);
  } catch (error) {
    console.error("Zone PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const zone = await (prisma as any).sportZone.delete({
      where: { id },
    });

    return NextResponse.json(zone);
  } catch (error) {
    console.error("Zone DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
