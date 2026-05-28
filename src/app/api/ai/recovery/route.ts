import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export type RecoveryStatus = "rest" | "light" | "moderate" | "ready";

interface RecoveryResult {
  status: RecoveryStatus;
  score: number;
  label: string;
  color: string;
  emoji: string;
  explanation: string;
  suggestions: string[];
  stats: {
    daysWorked: number;
    totalSets: number;
    totalExercises: number;
    streak: number;
  };
}

function calcLoadScore(daysWorked: number, totalSets: number, totalExercises: number, streak: number): number {
  const freqScore = (daysWorked / 7) * 35;
  const volumeScore = Math.min(totalExercises / 40, 1) * 30;
  const setsScore = Math.min(totalSets / 120, 1) * 25;
  const streakScore = Math.min(streak / 7, 1) * 10;
  return Math.round(freqScore + volumeScore + setsScore + streakScore);
}

function scoreToStatus(score: number): { status: RecoveryStatus; label: string; color: string; emoji: string } {
  if (score >= 80) return { status: "rest",     label: "Full Rest",        color: "#ef4444", emoji: "🔴" };
  if (score >= 60) return { status: "light",    label: "Active Recovery",  color: "#f59e0b", emoji: "🟡" };
  if (score >= 35) return { status: "moderate", label: "Train Normally",   color: "#3b82f6", emoji: "🔵" };
  return               { status: "ready",    label: "Push Hard",        color: "#22c55e", emoji: "🟢" };
}

const LANG_NAMES: Record<string, string> = {
  ar: "Arabic",
  fr: "French",
  en: "English",
};

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const lang = searchParams.get("lang") ?? "en";
    const langName = LANG_NAMES[lang] ?? "English";

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [recentWorkouts, streakData] = await Promise.all([
      prisma.workoutLog.findMany({
        where: { userId: session.user.id, loggedAt: { gte: sevenDaysAgo } },
        include: { exercises: true },
        orderBy: { loggedAt: "desc" },
      }),
      prisma.workoutStreak.findUnique({ where: { userId: session.user.id } }),
    ]);

    const daysWorked = new Set(
      recentWorkouts.map((w) => new Date(w.loggedAt).toDateString())
    ).size;
    const totalSets = recentWorkouts.reduce(
      (s, w) => s + w.exercises.reduce((ss, e) => ss + e.sets, 0), 0
    );
    const totalExercises = recentWorkouts.reduce((s, w) => s + w.exercises.length, 0);
    const streak = streakData?.currentStreak ?? 0;

    const score = calcLoadScore(daysWorked, totalSets, totalExercises, streak);
    const { status, label, color, emoji } = scoreToStatus(score);

    // Build context summary for AI explanation
    const contextSummary = recentWorkouts
      .slice(0, 5)
      .map((w) => `- ${new Date(w.loggedAt).toDateString()}: "${w.title}" (${w.exercises.length} exercises, ${w.exercises.reduce((s, e) => s + e.sets, 0)} sets)`)
      .join("\n");

    const prompt = `You are a sports recovery expert. Based on this athlete's last 7 days of training, give a short personalized recovery recommendation.

Training summary:
${contextSummary || "No workouts logged in the last 7 days."}

Stats:
- Days trained: ${daysWorked}/7
- Total exercises: ${totalExercises}
- Total sets: ${totalSets}
- Current streak: ${streak} days
- Load score: ${score}/100
- Recovery status: ${label}

Return ONLY a JSON object:
{
  "explanation": "2-3 sentence explanation of their recovery status and why",
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}

IMPORTANT: Write your entire response in ${langName}.`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a sports recovery expert. Respond only with valid JSON." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 512,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const { explanation, suggestions } = JSON.parse(raw);

    const result: RecoveryResult = {
      status,
      score,
      label,
      color,
      emoji,
      explanation: explanation ?? "Keep up the good work and listen to your body.",
      suggestions: suggestions ?? ["Stay hydrated", "Get 7-9 hours of sleep", "Eat enough protein"],
      stats: { daysWorked, totalSets, totalExercises, streak },
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Recovery API error:", error);
    return NextResponse.json({ error: "Failed to analyze recovery" }, { status: 500 });
  }
}
