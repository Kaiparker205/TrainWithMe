import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Need a customer ID. We can get it from the subscription record or user record.
    // For now, let's look at the subscription table.
    // If not found, we might need a Stripe Customer ID field on User model.
    // I'll assume for now we have a way to find/create customer.
    
    // Simpler: find the subscription to get the customer id if we stored it (we didn't yet).
    // Let's rely on email for now.
    
    const customers = await stripe.customers.list({
      email: session.user.email!,
      limit: 1,
    });

    const customerId = customers.data[0]?.id;

    if (!customerId) {
      return new NextResponse("Stripe customer not found", { status: 404 });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXTAUTH_URL}/dashboard`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    console.error("Portal session error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
