import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const role = await prisma.userRole.findFirst({
    where: { userId: session.user.id, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
  });
  return role ? session.user.id : null;
}

export async function GET() {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    // Fetch all active products from Stripe with their prices
    const products = await stripe.products.list({ active: true, limit: 100 });

    const prices = await stripe.prices.list({ active: true, limit: 100 });
    const pricesByProduct: Record<string, { id: string; nickname: string | null; unit_amount: number | null; currency: string; recurring: { interval: string } | null }[]> = {};
    for (const price of prices.data) {
      const productId = typeof price.product === "string" ? price.product : price.product.id;
      if (!pricesByProduct[productId]) pricesByProduct[productId] = [];
      pricesByProduct[productId].push({
        id: price.id,
        nickname: price.nickname,
        unit_amount: price.unit_amount,
        currency: price.currency,
        recurring: price.recurring ? { interval: price.recurring.interval } : null,
      });
    }

    const result = products.data.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      prices: pricesByProduct[p.id] ?? [],
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Stripe products fetch error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const body = await req.json();
    const { name, description, prices: priceInputs } = body as {
      name: string;
      description?: string;
      prices: {
        amount: number;       // in dollars, e.g. 9.99
        currency: string;     // e.g. "usd"
        interval: string;     // "month" | "year" | "one_time"
        nickname?: string;
      }[];
    };

    if (!name || !priceInputs?.length) {
      return new NextResponse("name and at least one price are required", { status: 400 });
    }

    // 1. Create the Stripe product
    const product = await stripe.products.create({
      name,
      description: description || undefined,
    });

    // 2. Create each price attached to the product
    const createdPrices = await Promise.all(
      priceInputs.map((p) =>
        stripe.prices.create({
          product: product.id,
          unit_amount: Math.round(p.amount * 100), // convert dollars → cents
          currency: p.currency.toLowerCase(),
          nickname: p.nickname || undefined,
          ...(p.interval !== "one_time"
            ? { recurring: { interval: p.interval as "month" | "year" } }
            : {}),
        })
      )
    );

    return NextResponse.json({
      id: product.id,
      name: product.name,
      description: product.description,
      prices: createdPrices.map((pr) => ({
        id: pr.id,
        nickname: pr.nickname,
        unit_amount: pr.unit_amount,
        currency: pr.currency,
        recurring: pr.recurring ? { interval: pr.recurring.interval } : null,
      })),
    });
  } catch (error) {
    console.error("Stripe product create error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
