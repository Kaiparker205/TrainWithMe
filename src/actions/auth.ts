"use server";
import { sendSMS } from "@/lib/sms";

import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";

export async function registerUser(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;
  const location = formData.get("location") as string;
  const phoneNumber = formData.get("phoneNumber") as string;
  const termsAccepted = formData.get("termsAccepted") === "true";

  if (!email || !password || !fullName || !location) {
    return { error: "Missing required fields" };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingUser) {
    return { error: "User already exists" };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        phoneNumber: phoneNumber,
        phoneVerified: true, 
        termsAccepted: termsAccepted,
        termsAcceptedAt: termsAccepted ? new Date() : null,
        profile: {
          create: {
            name: fullName,
            location: location,
          },
        },
      },
    });
    return { success: true, userId: user.id };
  } catch (error) {
    console.error("Registration error:", error);
    return { error: "Failed to create user" };
  }
}

export async function sendOTP(phoneNumber: string) {
  if (!phoneNumber) return { error: "Phone number required" };

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  try {
    await prisma.oTP.create({
      data: { phone: phoneNumber, code, expiresAt },
    });

    const response = await sendSMS(phoneNumber, `Your TrainWithMe verification code is: ${code}`);
    if (!response.success) return { error: response.error };

    return { success: true };
  } catch (error) {
    console.error("Error in sendOTP:", error);
    return { error: "Failed to send OTP" };
  }
}

export async function verifyOTP(phoneNumber: string, code: string) {
  if (!phoneNumber || !code) return { error: "Missing fields" };

  try {
    const otp = await prisma.oTP.findFirst({
      where: {
        phone: phoneNumber,
        code: code,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otp) return { error: "Invalid or expired code" };

    // Delete OTP after verification
    await prisma.oTP.delete({ where: { id: otp.id } });

    return { success: true };
  } catch (error) {
    console.error("Error in verifyOTP:", error);
    return { error: "Failed to verify OTP" };
  }
}