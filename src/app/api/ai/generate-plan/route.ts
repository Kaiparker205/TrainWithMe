import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are an elite certified fitness coach and nutritionist.
Generate a personalized training plan as valid JSON only — no markdown, no explanation, just the JSON object.`;

function buildPrompt(input: {
  goal: string;
  fitnessLevel: string;
  injuries: string;
  daysPerWeek: number;
  equipment: string;
  includeNutrition: boolean;
}) {
  return `Generate a ${input.daysPerWeek}-day per week training plan for the following athlete:

Goal: ${input.goal}
Fitness Level: ${input.fitnessLevel}
Injuries/Limitations: ${input.injuries || "None"}
Available Equipment: ${input.equipment}
Include Nutrition Plan: ${input.includeNutrition}

Return ONLY a JSON object matching this exact schema:
{
  "trainingPlan": {
    "title": "string",
    "description": "string",
    "exercises": [
      {
        "name": "string",
        "sets": number,
        "reps": "string (e.g. '12' or '8-12')",
        "duration": number_or_null,
        "rest": number,
        "dayOfWeek": number_0_to_6,
        "order": number
      }
    ],
    "schedules": [
      {
        "dayOfWeek": number_0_to_6,
        "sessionName": "string",
        "focusArea": "string",
        "startTime": "HH:mm",
        "endTime": "HH:mm",
        "notes": "string"
      }
    ]
  }${input.includeNutrition ? `,
  "nutritionPlan": {
    "title": "string",
    "description": "string",
    "meals": [
      {
        "name": "string",
        "calories": number,
        "protein": number,
        "carbs": number,
        "fats": number,
        "dayOfWeek": null,
        "mealTime": "Breakfast|Lunch|Dinner|Snack",
        "ingredients": "string",
        "instructions": "string",
        "order": number
      }
    ]
  }` : ""}
}`;
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { goal, fitnessLevel, injuries, daysPerWeek, equipment, includeNutrition } = body;

    if (!goal || !fitnessLevel || !daysPerWeek || !equipment) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt({ goal, fitnessLevel, injuries, daysPerWeek, equipment, includeNutrition }) },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 4096,
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("No response from AI");

    const parsed = JSON.parse(raw);
    const { trainingPlan: tp, nutritionPlan: np } = parsed;

    // Save training plan
    const savedPlan = await prisma.trainingPlan.create({
      data: {
        title: tp.title,
        description: `[AI Generated] ${tp.description}`,
        coachId: session.user.id,
        exercises: {
          create: (tp.exercises ?? [])
            .filter((ex: { name: string }) => ex.name.toLowerCase() !== "rest")
            .map((ex: {
              name: string; sets: number; reps?: string; duration?: number | null;
              rest?: number; dayOfWeek?: number | null; order: number;
            }) => ({
              name: ex.name,
              sets: ex.sets ?? 1,
              reps: ex.reps ?? null,
              duration: ex.duration ? Math.round(ex.duration) : null,
              rest: ex.rest ? Math.round(ex.rest) : 60,
              dayOfWeek: ex.dayOfWeek ?? null,
              order: ex.order,
            })),
        },
        schedules: {
          create: (tp.schedules ?? []).map((s: {
            dayOfWeek: number; sessionName?: string; focusArea?: string;
            startTime?: string; endTime?: string; notes?: string;
          }) => ({
            dayOfWeek: s.dayOfWeek,
            sessionName: s.sessionName ?? null,
            focusArea: s.focusArea ?? null,
            startTime: s.startTime ?? null,
            endTime: s.endTime ?? null,
            notes: s.notes ?? null,
          })),
        },
      },
    });

    // Save nutrition plan if requested
    let savedNutritionPlan = null;
    if (includeNutrition && np) {
      savedNutritionPlan = await prisma.nutritionPlan.create({
        data: {
          title: np.title,
          description: `[AI Generated] ${np.description}`,
          coachId: session.user.id,
          meals: {
            create: (np.meals ?? []).map((m: {
              name: string; calories?: number; protein?: number; carbs?: number; fats?: number;
              dayOfWeek?: number | null; mealTime?: string; ingredients?: string;
              instructions?: string; order: number;
            }) => ({
              name: m.name,
              calories: m.calories ?? null,
              protein: m.protein ?? null,
              carbs: m.carbs ?? null,
              fats: m.fats ?? null,
              dayOfWeek: m.dayOfWeek ?? null,
              mealTime: m.mealTime ?? null,
              ingredients: m.ingredients ?? null,
              instructions: m.instructions ?? null,
              order: m.order,
            })),
          },
        },
      });
    }

    return NextResponse.json({
      trainingPlanId: savedPlan.id,
      nutritionPlanId: savedNutritionPlan?.id ?? null,
      trainingPlan: savedPlan,
    });
  } catch (error) {
    console.error("Generate Plan error:", error);
    return NextResponse.json({ error: "Failed to generate plan" }, { status: 500 });
  }
}
