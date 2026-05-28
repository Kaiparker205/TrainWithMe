import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        email: true,
        emailVerified: true,
        phoneNumber: true,
        phoneVerified: true,
        password: true,
        accounts: { select: { provider: true } },
      },
    });

    if (!user) return new NextResponse("Not found", { status: 404 });

    return NextResponse.json({
      email: user.email,
      emailVerified: user.emailVerified,
      phoneNumber: user.phoneNumber,
      phoneVerified: user.phoneVerified,
      hasPassword: !!user.password,
      providers: user.accounts.map((a) => a.provider),
    });
  } catch (error) {
    console.error("profile/security GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
