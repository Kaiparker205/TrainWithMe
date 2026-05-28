import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get("Stripe-Signature") as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error: any) {
    console.error(`Webhook signature verification failed: ${error.message}`);
    return new NextResponse(`Webhook Error: ${error.message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;

        if (!userId) {
          console.error("No userId found in checkout session metadata");
          return new NextResponse("Webhook error: No userId metadata", { status: 400 });
        }

        // Make sure this is a subscription mode checkout
        if (session.mode === "subscription" && session.subscription) {
          const subscriptionId = session.subscription as string;
          const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as any;

          if (session.metadata?.type === "coach_plan") {
            // Coach plan purchase — upsert the CoachClient relationship only
            const coachId = session.metadata.coachId;
            const planId = session.metadata.planId;

            if (coachId) {
              await (prisma as any).coachClient.upsert({
                where: { coachId_clientId: { coachId, clientId: userId } },
                update: { planId, status: "ACTIVE" },
                create: { coachId, clientId: userId, planId, status: "ACTIVE" },
              });
            }
          } else {
            // Platform subscription (Pro, VIP, etc.) — update the subscription record
            await prisma.subscription.upsert({
              where: { userId },
              update: {
                status: subscription.status,
                priceId: subscription.items.data[0].price.id,
                productId: subscription.items.data[0].price.product as string,
                cancelAtPeriodEnd: subscription.cancel_at_period_end,
                currentPeriodEnd: new Date(subscription.current_period_end * 1000),
              },
              create: {
                id: subscription.id,
                userId: userId,
                status: subscription.status,
                priceId: subscription.items.data[0].price.id,
                productId: subscription.items.data[0].price.product as string,
                cancelAtPeriodEnd: subscription.cancel_at_period_end,
                currentPeriodEnd: new Date(subscription.current_period_end * 1000),
              },
            });
          }
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as any;

        if (invoice.subscription) {
          const subscriptionId = invoice.subscription as string;
          const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as any;

          // Update the global subscription record extending its active timeframe
          await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: subscription.status,
              priceId: subscription.items.data[0].price.id,
              productId: subscription.items.data[0].price.product as string,
              cancelAtPeriodEnd: subscription.cancel_at_period_end,
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            },
          });
        }
        break;
      }
      
      case "customer.subscription.deleted": {
        const subscription = event.data.object as any;

        await prisma.subscription.update({
          where: { id: subscription.id },
          data: {
            status: "canceled", // Stripe's payload marks it canceled when totally deleted
            cancelAtPeriodEnd: false, // immediate removal
          },
        });
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new NextResponse(null, { status: 200 });
  } catch (error: any) {
    console.error(`Error tracking stripe webhooks internally: ${error.message}`);
    return new NextResponse(`Database Sync Error: ${error.message}`, { status: 500 });
  }
}
