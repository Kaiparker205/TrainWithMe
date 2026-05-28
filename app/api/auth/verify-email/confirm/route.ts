import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");
    if (!token) return new NextResponse("Missing token", { status: 400 });

    const record = await prisma.verificationToken.findUnique({ where: { token } });
    if (!record || record.expires < new Date()) {
      return new NextResponse("Invalid or expired token", { status: 400 });
    }

    await prisma.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    });
    await prisma.verificationToken.delete({ where: { token } });

    // Redirect to profile with success param
    return NextResponse.redirect(new URL("/profile?emailVerified=1", req.url));
  } catch (error) {
    console.error("verify-email/confirm error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
