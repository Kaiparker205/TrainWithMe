import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Groq from "groq-sdk";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

const SYSTEM_PROMPT = `You are CoachAI, an expert fitness coach and sports nutritionist.
You help athletes with training plans, exercise form, nutrition, recovery, and motivation.

IMPORTANT — Agency & Tools:
1. You have memory of the user's dashboard (injected below).
2. If the user asks about their history or patterns (e.g. "When did I last train?") and you don't see it in the context, you MUST use the query tools (query_workout_history, etc.) to find out.
3. When the user shares a plan, save it using save_training_plan or save_nutrition_plan.

After saving or retrieving data, confirm what you did in a friendly summary.
For all other questions, give concise, practical advice with markdown formatting.`;

async function getUserContext(userId: string) {
  try {
    const [profile, workouts, food, progress] = await Promise.all([
      prisma.profile.findUnique({ where: { userId } }),
      prisma.workoutLog.findMany({
        where: { userId },
        orderBy: { loggedAt: "desc" },
        take: 3,
        include: { exercises: true }
      }),
      prisma.foodEntry.findMany({
        where: { userId },
        orderBy: { loggedAt: "desc" },
        take: 3
      }),
      prisma.userProgress.findMany({
        where: { userId },
        orderBy: { recordedAt: "desc" },
        take: 5
      })
    ]);

    let context = "\n\n=== CLIENT DATA RECALL (DASHBOARD) ===\n";
    
    if (profile) {
      context += `[Profile] Fitness Level: ${profile.fitnessLevel || "Unknown"}, Bio: ${profile.bio || "None"}\n`;
    }

    if (progress.length > 0) {
      context += "[Latest Progress]: " + progress.map(p => 
        `${p.category}: ${p.value}${p.unit} (${new Date(p.recordedAt).toLocaleDateString()})`
      ).join(" | ") + "\n";
    }

    if (workouts.length > 0) {
      context += "[Recent Workouts]:\n" + workouts.map(w => {
        const exs = w.exercises.map(e => e.name).join(", ");
        const note = w.notes ? ` — note: "${w.notes}"` : "";
        return `- ${new Date(w.loggedAt).toLocaleDateString()}: ${w.title} (${exs})${note}`;
      }).join("\n") + "\n";
    }

    if (food.length > 0) {
      context += "[Recent Meals]: " + food.map(f => 
        `${f.name} (${f.calories || 0}kcal)`
      ).join(", ") + "\n";
    }

    return context;
  } catch (error) {
    console.error("Context fetch error:", error);
    return "";
  }
}

// ─── Model registry ────────────────────────────────────────────────────────

export const MODELS = {
  groq: [
    { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", badge: "Best" },
    { id: "openai/gpt-oss-20b",  label: "GPT-OSS 20B",  badge: "Fast" },
    { id: "qwen/qwen3.8-27b",    label: "Qwen3.8 27B",  badge: "" },
  ],
  gemini: [
    { id: "gemini-3.5-flash",      label: "Gemini 3.5 Flash",      badge: "Best" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite", badge: "Fast" },
    { id: "gemini-2.5-flash",      label: "Gemini 2.5 Flash",      badge: "" },
  ],
  ollama: [
    { id: "llama3.2:1b", label: "Llama 3.2 1B", badge: "Local" },
  ],
};

function isGemini(model: string) {
  return model.startsWith("gemini");
}
function isOllama(model: string) {
  return model.includes("llama3.2");
}

// ─── Tool definitions (Groq format) ───────────────────────────────────────

const TOOLS: Groq.Chat.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "save_training_plan",
      description: "Saves the user's training plan. Call when user shares a workout schedule.",
      parameters: {
        type: "object" as const,
        properties: {
          title:       { type: "string" },
          description: { type: "string" },
          exercises: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name:      { type: "string" },
                sets:      { type: "number" },
                reps:      { type: "string" },
                duration:  { type: ["number", "null"] },
                rest:      { type: "number" },
                dayOfWeek: { type: "number", description: "0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat" },
                order:     { type: "number" },
              },
              required: ["name", "sets", "dayOfWeek", "order"],
            },
          },
        },
        required: ["title", "exercises"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_nutrition_plan",
      description: "Saves the user's nutrition/diet plan. Call when user shares their meals.",
      parameters: {
        type: "object" as const,
        properties: {
          title:       { type: "string" },
          description: { type: "string" },
          meals: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name:         { type: "string" },
                mealTime:     { type: "string" },
                calories:     { type: ["number", "null"] },
                protein:      { type: ["number", "null"] },
                carbs:        { type: ["number", "null"] },
                fats:         { type: ["number", "null"] },
                ingredients:  { type: ["string", "null"] },
                instructions: { type: ["string", "null"] },
                dayOfWeek:    { type: ["number", "null"] },
                order:        { type: "number" },
              },
              required: ["name", "mealTime", "order"],
            },
          },
        },
        required: ["title", "meals"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_workout_history",
      description: "Search the user's previous workout logs. Use this to find past training data.",
      parameters: {
        type: "object" as const,
        properties: {
          searchQuery: { type: "string", description: "Keyword to search in workout title or notes" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_food_history",
      description: "Search the user's previous meal logs. Use this to find historical nutrition data.",
      parameters: {
        type: "object" as const,
        properties: {
          searchQuery: { type: "string", description: "Food name or keyword" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_progress_history",
      description: "Get historical measurements for weight, bodyfat, calories, etc.",
      parameters: {
        type: "object" as const,
        properties: {
          category: { type: "string", description: "e.g. weight, bodyfat, muscle, calories, steps" },
          limit: { type: "number", default: 10 },
        },
      },
    },
  },
];

// ─── Gemini tool declarations (SchemaType format, no array union types) ───

const GEMINI_TOOLS = [{
  functionDeclarations: [
    {
      name: "save_training_plan",
      description: "Saves the user's training plan to their account. Call when the user shares a workout schedule or training routine.",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          title:       { type: SchemaType.STRING, description: "Plan name" },
          description: { type: SchemaType.STRING, description: "Brief summary", nullable: true },
          exercises: {
            type: SchemaType.ARRAY,
            description: "All exercises across all training days",
            items: {
              type: SchemaType.OBJECT,
              properties: {
                name:      { type: SchemaType.STRING },
                sets:      { type: SchemaType.NUMBER },
                reps:      { type: SchemaType.STRING, nullable: true },
                duration:  { type: SchemaType.NUMBER, nullable: true, description: "Seconds" },
                rest:      { type: SchemaType.NUMBER, nullable: true, description: "Rest seconds" },
                dayOfWeek: { type: SchemaType.NUMBER, description: "0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat" },
                order:     { type: SchemaType.NUMBER },
              },
              required: ["name", "sets", "dayOfWeek", "order"],
            },
          },
        },
        required: ["title", "exercises"],
      },
    },
    {
      name: "save_nutrition_plan",
      description: "Saves the user's nutrition/diet plan. Call when user shares meals or a diet plan.",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          title:       { type: SchemaType.STRING },
          description: { type: SchemaType.STRING, nullable: true },
          meals: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                name:         { type: SchemaType.STRING },
                mealTime:     { type: SchemaType.STRING, description: "Breakfast, Lunch, Dinner, or Snack" },
                calories:     { type: SchemaType.NUMBER, nullable: true },
                protein:      { type: SchemaType.NUMBER, nullable: true },
                carbs:        { type: SchemaType.NUMBER, nullable: true },
                fats:         { type: SchemaType.NUMBER, nullable: true },
                ingredients:  { type: SchemaType.STRING, nullable: true },
                instructions: { type: SchemaType.STRING, nullable: true },
                dayOfWeek:    { type: SchemaType.NUMBER, nullable: true },
                order:        { type: SchemaType.NUMBER },
              },
              required: ["name", "mealTime", "order"],
            },
          },
        },
        required: ["title", "meals"],
      },
    },
    {
      name: "query_workout_history",
      description: "Search past workout logs",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          searchQuery: { type: SchemaType.STRING },
        }
      }
    },
    {
      name: "query_food_history",
      description: "Search past meal logs",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          searchQuery: { type: SchemaType.STRING },
        }
      }
    },
    {
      name: "query_progress_history",
      description: "Get historical measurements",
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          category: { type: SchemaType.STRING, description: "weight, bodyfat, etc." },
          limit: { type: SchemaType.NUMBER }
        }
      }
    }
  ],
}];

// ─── Tool executor ─────────────────────────────────────────────────────────

async function executeTool(name: string, args: Record<string, unknown>, userId: string) {
  if (name === "save_training_plan") {
    const { title, description, exercises = [] } = args as {
      title: string; description?: string;
      exercises: { name: string; sets: number; reps?: string; duration?: number | null;
        rest?: number; dayOfWeek: number; order: number }[];
    };
    const valid = exercises.filter((ex) => ex.name.toLowerCase() !== "rest");
    const plan = await prisma.trainingPlan.create({
      data: {
        title,
        description: `[AI Generated] ${description ?? ""}`,
        coachId: userId,
        exercises: {
          create: valid.map((ex) => ({
            name: ex.name,
            sets: ex.sets ?? 1,
            reps: ex.reps ?? null,
            duration: ex.duration ? Math.round(ex.duration) : null,
            rest: ex.rest ? Math.round(ex.rest) : 60,
            dayOfWeek: ex.dayOfWeek,
            order: ex.order,
          })),
        },
      },
    });
    return { success: true, planId: plan.id, title: plan.title, exerciseCount: valid.length };
  }

  if (name === "save_nutrition_plan") {
    const { title, description } = args as any; 
    const plan = await prisma.nutritionPlan.create({
      data: {
        title,
        description: `[AI Generated] ${description ?? ""}`,
        coachId: userId,
        meals: {
          create: (args.meals as any[]).map((m: any, i: number) => ({
            name: m.name, mealTime: m.mealTime,
            calories: m.calories ?? null, protein: m.protein ?? null,
            carbs: m.carbs ?? null, fats: m.fats ?? null,
            ingredients: m.ingredients ?? null, instructions: m.instructions ?? null,
            dayOfWeek: m.dayOfWeek ?? null, order: m.order ?? i,
          })),
        },
      },
    });
    return { success: true, planId: plan.id, title: plan.title, mealCount: (args.meals as any[]).length };
  }

  if (name === "query_workout_history") {
    const { searchQuery = "" } = args as { searchQuery?: string };
    const logs = await prisma.workoutLog.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: searchQuery } },
          { notes: { contains: searchQuery } },
          { exercises: { some: { name: { contains: searchQuery } } } }
        ]
      },
      orderBy: { loggedAt: "desc" },
      take: 5,
      include: { exercises: true }
    });
    return {
      count: logs.length,
      logs: logs.map(l => ({
        date: l.loggedAt,
        title: l.title,
        exercises: l.exercises.map(e => `${e.name} (${e.sets}x${e.reps || "rep"})`).join(", "),
        notes: l.notes || undefined,
      }))
    };
  }

  if (name === "query_food_history") {
    const { searchQuery = "" } = args as { searchQuery?: string };
    const entries = await prisma.foodEntry.findMany({
      where: {
        userId,
        OR: [
          { name: { contains: searchQuery } },
          { notes: { contains: searchQuery } }
        ]
      },
      orderBy: { loggedAt: "desc" },
      take: 10
    });
    return {
      count: entries.length,
      entries: entries.map(e => ({
        date: e.loggedAt,
        name: e.name,
        macros: `${e.calories || 0}kcal, P:${e.protein || 0}g, C:${e.carbs || 0}g, F:${e.fats || 0}g`
      }))
    };
  }

  if (name === "query_progress_history") {
    const { category, limit = 5 } = args as { category: string, limit?: number };
    const data = await prisma.userProgress.findMany({
      where: { userId, category },
      orderBy: { recordedAt: "desc" },
      take: limit
    });
    return {
      category,
      entries: data.map(d => ({ date: d.recordedAt, value: d.value, unit: d.unit }))
    };
  }

  return { success: false, error: "Unknown tool" };
}

// ─── Groq handler ──────────────────────────────────────────────────────────

async function handleGroq(
  model: string,
  groqMessages: Groq.Chat.ChatCompletionMessageParam[],
  userId: string,
  controller: ReadableStreamDefaultController,
  enc: TextEncoder,
) {
  let fullResponse = "";

  const streamChunk = (content: string) => {
    const chunk = { choices: [{ delta: { content }, index: 0, finish_reason: null }] };
    controller.enqueue(enc.encode(`data: ${JSON.stringify(chunk)}\n\n`));
    fullResponse += content;
  };

  const first = await groq.chat.completions.create({
    model,
    messages: groqMessages,
    tools: TOOLS,
    tool_choice: "auto",
    stream: false,
    max_tokens: 2048,
    temperature: 0.7,
  });

  const firstMsg = first.choices[0].message;
  const toolCalls = firstMsg.tool_calls ?? [];
  const toolResults: Groq.Chat.ChatCompletionToolMessageParam[] = [];

  for (const tc of toolCalls) {
    const args = JSON.parse(tc.function.arguments ?? "{}");
    const result = await executeTool(tc.function.name, args, userId);
    toolResults.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });
  }

  if (toolCalls.length > 0) {
    controller.enqueue(enc.encode(`data: {"_meta":{"planSaved":true}}\n\n`));
    const followUp = await groq.chat.completions.create({
      model,
      messages: [...groqMessages, firstMsg as Groq.Chat.ChatCompletionMessageParam, ...toolResults],
      stream: true, max_tokens: 1024, temperature: 0.7,
    });
    for await (const chunk of followUp) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) streamChunk(content);
    }
  } else if (firstMsg.content) {
    const words = firstMsg.content.split(/(\s+)/);
    for (const word of words) {
      streamChunk(word);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return fullResponse;
}

// ─── Gemini handler (1 call for chat, 2 calls for plan saving) ───────────

async function handleGemini(
  modelId: string,
  messages: { role: "user" | "assistant"; content: string }[],
  userId: string,
  controller: ReadableStreamDefaultController,
  enc: TextEncoder,
) {
  let fullResponse = "";

  const streamChunk = (text: string) => {
    fullResponse += text;
    const chunk = { choices: [{ delta: { content: text }, index: 0, finish_reason: null }] };
    controller.enqueue(enc.encode(`data: ${JSON.stringify(chunk)}\n\n`));
  };

  const sendError = (msg: string) => {
    streamChunk(msg);
  };

  const model = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction: SYSTEM_PROMPT + (await getUserContext(userId)),
    tools: GEMINI_TOOLS,
  });

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));

  const chat = model.startChat({ history });
  const lastMsg = messages[messages.length - 1].content;

  const attemptGemini = async (retryLeft = 1): Promise<void> => {
    try {
      const result = await chat.sendMessage(lastMsg);
      const fnCalls = result.response.functionCalls();

      if (fnCalls && fnCalls.length > 0) {
        controller.enqueue(enc.encode(`data: {"_meta":{"planSaved":true}}\n\n`));
        const fnResponses = await Promise.all(
          fnCalls.map(async (fc) => {
            const res = await executeTool(fc.name, fc.args as Record<string, unknown>, userId);
            return { functionResponse: { name: fc.name, response: res } };
          })
        );
        const followStream = await chat.sendMessageStream(fnResponses);
        for await (const chunk of followStream.stream) {
          const text = chunk.text();
          if (text) streamChunk(text);
        }
      } else {
        const text = result.response.text();
        const words = text.split(/(\s+)/);
        for (const word of words) {
          streamChunk(word);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    } catch (err: unknown) {
      const e = err as { status?: number; errorDetails?: { retryDelay?: string }[] };

      if (e.status === 429 && retryLeft > 0) {
        // Parse retry delay from Gemini error (e.g. "21s")
        const retryInfo = e.errorDetails?.find((d) => d.retryDelay);
        const delaySec = retryInfo?.retryDelay
          ? parseInt(retryInfo.retryDelay) + 2
          : 25;

        streamChunk(`⏳ Gemini rate limit reached. Retrying automatically in ${delaySec}s...`);
        await new Promise((r) => setTimeout(r, delaySec * 1000));

        // Clear the waiting message from the stream
        fullResponse = "";
        streamChunk(" \n");

        await attemptGemini(retryLeft - 1);
      } else if (e.status === 429) {
        sendError(
          "⚠️ Gemini rate limit still active. Please switch to a **Groq model** for unlimited requests, or wait a minute and try again."
        );
      } else {
        throw err;
      }
    }
  };

  await attemptGemini();

  return fullResponse;
}

// ─── Ollama handler (Local) ────────────────────────────────────────────────

async function handleOllama(
  model: string,
  messages: { role: "user" | "assistant"; content: string }[],
  userId: string,
  controller: ReadableStreamDefaultController,
  enc: TextEncoder,
) {
  let fullResponse = "";
  try {
    const response = await fetch("http://localhost:11434/api/chat", {
      method: "POST",
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT + (await getUserContext(userId)) },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ],
        stream: true,
      }),
    });

    if (!response.ok) throw new Error("Ollama connection failed. Ensure Ollama is running locally.");

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No reader");

    for (; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = new TextDecoder().decode(value);
      const lines = chunk.split("\n").filter(Boolean);
      for (const line of lines) {
        const parsed = JSON.parse(line);
        const content = parsed.message?.content;
        if (content) {
          fullResponse += content;
          const streamData = { choices: [{ delta: { content }, index: 0, finish_reason: null }] };
          controller.enqueue(enc.encode(`data: ${JSON.stringify(streamData)}\n\n`));
        }
      }
    }
  } catch (err) {
    const errorMsg = `⚠️ **Local AI Connection Error**: Could not connect to Ollama at \`localhost:11434\`. \n\n*Make sure Ollama is running and you have the \`${model}\` model pulled.*`;
    const streamData = { choices: [{ delta: { content: errorMsg }, index: 0, finish_reason: null }] };
    controller.enqueue(enc.encode(`data: ${JSON.stringify(streamData)}\n\n`));
    fullResponse = errorMsg;
  }
  return fullResponse;
}

// ─── Route ─────────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const messages: { role: "user" | "assistant"; content: string }[] = body.messages ?? [];
    const model: string = body.model ?? "openai/gpt-oss-120b";

    if (!messages.length) return NextResponse.json({ error: "No messages" }, { status: 400 });

    const lastUser = messages[messages.length - 1];
    await prisma.aICoachMessage.create({
      data: { userId: session.user.id, role: "USER", content: lastUser.content },
    });

    const userContext = await getUserContext(session.user.id);
    const dynamicSystemPrompt = SYSTEM_PROMPT + userContext;

    const groqMessages: Groq.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: dynamicSystemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    let fullResponse = "";

    const readable = new ReadableStream({
      async start(controller) {
        const enc = new TextEncoder();
        try {
          if (isGemini(model)) {
            fullResponse = await handleGemini(model, messages, session.user!.id!, controller, enc);
          } else if (isOllama(model)) {
            fullResponse = await handleOllama(model, messages, session.user!.id!, controller, enc);
          } else {
            fullResponse = await handleGroq(model, groqMessages, session.user!.id!, controller, enc);
          }
          controller.enqueue(enc.encode("data: [DONE]\n\n"));
        } catch (err) {
          console.error("Stream error:", err);
          controller.enqueue(enc.encode(`data: {"_error":"${(err as Error).message}"}\n\n`));
          controller.enqueue(enc.encode("data: [DONE]\n\n"));
        } finally {
          controller.close();
          if (fullResponse) {
            prisma.aICoachMessage
              .create({ data: { userId: session.user!.id!, role: "ASSISTANT", content: fullResponse } })
              .catch(console.error);
          }
        }
      },
    });

    return new Response(readable, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
    });
  } catch (error) {
    console.error("Chat POST error:", error);
    return NextResponse.json({ error: "Failed to get AI response" }, { status: 500 });
  }
}
