import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { seedTranslations } from "@/actions/translations";

const translationCache: Record<string, { data: Record<string, string>; timestamp: number }> = {};
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string }> }
) {
  const { lang } = await params;

  // Check server-side memory cache
  const cached = translationCache[lang];
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return NextResponse.json(cached.data, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  try {
    let traductions = await prisma.traduction.findMany();
    
    // Auto-seed if empty or in dev to pick up new keys
    if (traductions.length === 0 || process.env.NODE_ENV === "development") {
      await seedTranslations();
      traductions = await prisma.traduction.findMany();
    }
    
    const translations: Record<string, string> = {};
    
    traductions.forEach((t) => {
      let value = "";
      if (lang === "ar") value = t.descAr || "";
      else if (lang === "fr") value = t.descFr || "";
      else value = t.descEng || "";
      
      translations[t.key] = value || t.descEng || t.key;
    });

    // Update server-side memory cache
    translationCache[lang] = { data: translations, timestamp: Date.now() };

    return NextResponse.json(translations, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Translation API error:", error);
    return NextResponse.json({ error: "Internal Error", message: error instanceof Error ? error.message : "Unknown error" }, { status: 500 });
  }
}
