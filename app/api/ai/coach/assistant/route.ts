import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const DEFAULT_SYSTEM_PROMPT = `You are an expert Head Coach assistant. Your job is to help human trainers manage their clients better.
When analyzing client data:
- Look for patterns in adherence (e.g. missing workouts, skipping meals).
- Identify performance plateaus.
- Flag health risks or lack of progress.
- Suggest specific adjustments for the trainer to consider.

When drafting plans:
- Follow standard sport science principles.
- Tailor to the client's current fitness level and recent history.
- Keep descriptions concise and professional.`;

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { action, clientId, clientData, prompt } = body;

    // 1. Fetch prompt from database
    const dbPrompt = await prisma.aiPrompt.findUnique({
      where: { action }
    });

    let systemContent = dbPrompt?.systemPrompt || DEFAULT_SYSTEM_PROMPT;
    let userContent = "";

    if (dbPrompt) {
      // Use dynamic template
      // Simple variable substitution: ${clientData}, ${prompt}, ${time}
      userContent = dbPrompt.userTemplate
        .replace(/\$\{clientData\}/g, JSON.stringify(clientData))
        .replace(/\$\{prompt\}/g, prompt || "")
        .replace(/\$\{time\}/g, new Date().toLocaleTimeString());
    } else {
      // Fallback for hardcoded "draft_plan" if not yet seeded
      if (action === "draft_plan") {
        userContent = `Create a draft ${prompt} for this client. 
          Client Data: ${JSON.stringify(clientData)}
          Make it realistic and progressive.`;
      } else {
        userContent = prompt || "No instruction provided.";
      }
    }

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: userContent }
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.7,
    });

    const responseText = completion.choices[0].message.content;

    return NextResponse.json({ result: responseText });
  } catch (error) {
    console.error("Coach Assistant API error:", error);
    return NextResponse.json({ error: "Failed to generate AI insight" }, { status: 500 });
  }
}
