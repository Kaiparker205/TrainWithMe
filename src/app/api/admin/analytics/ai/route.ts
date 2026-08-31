import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { requirePageRole } from "@/lib/requirePageRole";
import { getAdminAnalytics } from "@/lib/adminAnalytics";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are a senior product and data analyst for "TrainWithMe", a gamified fitness platform (workouts, XP/levels, training zones, guilds, coaches, community posts, VIP subscriptions).

You are given a JSON snapshot of platform analytics. Write a concise report in Markdown for the platform admins with exactly these sections:

## Summary
2-3 sentences on the overall health of the platform.

## Key Trends
Bullet points on growth, activity and engagement patterns you can actually see in the data (mention numbers).

## Concerns
Bullet points on red flags: drops, stagnation, low engagement ratios, banned-user counts, empty zones/guilds. If something looks fine, don't invent problems.

## Recommendations
3-5 specific, actionable suggestions for the admins, based only on the data provided.

Rules: base every statement on the provided numbers — never invent data. Keep it under 400 words. Plain, direct language.`;

// POST /api/admin/analytics/ai — AI-generated analysis of platform analytics
export async function POST(req: Request) {
  try {
    const guard = await requirePageRole("/admin/analytics");
    if (guard.error) return guard.error;

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not configured on the server" },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const days = Math.min(Math.max(parseInt(body?.days ?? "30", 10) || 30, 1), 365);
    const question =
      typeof body?.question === "string" ? body.question.slice(0, 500).trim() : "";

    const analytics = await getAdminAnalytics(days);

    let userContent = `Analytics snapshot for the last ${days} days:\n${JSON.stringify(analytics)}`;
    if (question) {
      userContent += `\n\nAfter the report, answer this admin question in an extra "## Your Question" section: ${question}`;
    }

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
      model: "openai/gpt-oss-120b",
      temperature: 0.4,
    });

    const result = completion.choices[0]?.message?.content ?? "";
    if (!result) {
      return NextResponse.json({ error: "AI returned an empty response" }, { status: 502 });
    }

    return NextResponse.json({ result, days, generatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("[ADMIN_ANALYTICS_AI_POST]", error);
    return NextResponse.json({ error: "Failed to generate AI analysis" }, { status: 500 });
  }
}
