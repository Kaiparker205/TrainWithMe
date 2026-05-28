import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { sendEmailVerification } from "@/lib/email";
import crypto from "crypto";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return new NextResponse("User not found", { status: 404 });
    if (user.emailVerified) {
      return NextResponse.json({ error: "Email already verified" }, { status: 400 });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    // Upsert token in VerificationToken table
    await prisma.verificationToken.deleteMany({ where: { identifier: user.email } });
    await prisma.verificationToken.create({
      data: { identifier: user.email, token, expires },
    });

    await sendEmailVerification(user.email, token);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("verify-email/send error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
