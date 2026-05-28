import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// Save phone number and mark verified after OTP was confirmed client-side
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { phoneNumber } = await req.json();
    if (!phoneNumber) return NextResponse.json({ error: "Phone number required" }, { status: 400 });

    await prisma.user.update({
      where: { id: session.user.id },
      data: { phoneNumber, phoneVerified: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("profile/phone error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
