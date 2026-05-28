import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Use upsert to ensure a profile always exists when accessed
    const profile = await prisma.profile.upsert({
      where: { userId: session.user.id },
      update: {}, // No updates needed
      create: {
        userId: session.user.id,
        name: session.user.name || session.user.email?.split("@")[0] || "User",
        avatarUrl: session.user.image,
      },
      include: {
        rank: true,
      },
    });

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Profile GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    
    // Safety check: don't allow updating sensitive fields manually if they should be system-driven
    // Though for now we'll allow standard profile updates
    const { name, avatarUrl, bio, location, fitnessLevel, yearsExperience, hourlyRate, isCoach, specialties } = body;

    const profile = await prisma.profile.upsert({
      where: { userId: session.user.id },
      update: {
        name,
        avatarUrl,
        bio,
        location,
        fitnessLevel,
        yearsExperience: yearsExperience !== undefined && yearsExperience !== "" ? parseInt(yearsExperience) : undefined,
        hourlyRate: hourlyRate !== undefined && hourlyRate !== "" ? parseFloat(hourlyRate) : undefined,
        isCoach: isCoach !== undefined ? isCoach : undefined,
        specialties: specialties !== undefined ? specialties : undefined,
      },
      create: {
        userId: session.user.id,
        name,
        avatarUrl,
        bio,
        location,
        fitnessLevel,
        yearsExperience: yearsExperience !== undefined && yearsExperience !== "" ? parseInt(yearsExperience) : 0,
        hourlyRate: hourlyRate !== undefined && hourlyRate !== "" ? parseFloat(hourlyRate) : 0,
        isCoach: isCoach || false,
        specialties: specialties ?? [],
      },
    });

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Profile PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
