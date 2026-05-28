import { NextResponse } from "next/server";
import { seedTranslations } from "@/actions/translations";

export async function GET() {
  const result = await seedTranslations();
  return NextResponse.json(result);
}
