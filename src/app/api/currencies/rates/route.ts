import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const exchangeRateModel = (prisma as any).exchangeRate;
    if (!exchangeRateModel) {
      console.warn("[currencies/rates] exchangeRate model not found on prisma client — client may be stale. Run: npx prisma generate");
      return NextResponse.json({ rates: {}, warning: "ExchangeRate model unavailable" }, { status: 200 });
    }

    const rates = await exchangeRateModel.findMany();

    // Convert array to a record: { USD: 1.0, MAD: 10.1, ... }
    const ratesMap = (rates as { currency: string; rate: number }[]).reduce(
      (acc, curr) => { acc[curr.currency] = curr.rate; return acc; },
      {} as Record<string, number>
    );

    return NextResponse.json({ rates: ratesMap });
  } catch (error: any) {
    console.error("ExchangeRates GET error:", error.message);
    return NextResponse.json({ rates: {}, error: error.message }, { status: 200 });
  }
}
