import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

function createClient() {
  const dbUrl = new URL(process.env.DATABASE_URL!);
  const adapter = new PrismaMariaDb({
    host: dbUrl.hostname,
    port: parseInt(dbUrl.port, 10) || 3306,
    user: dbUrl.username,
    password: dbUrl.password,
    database: dbUrl.pathname.slice(1),
    connectionLimit: 5,
  });
  return new PrismaClient({ adapter });
}

const prisma = createClient();

const prompts = [
  {
    action: "analyze_client",
    systemPrompt: "You are an expert Head Coach assistant. Your job is to help human trainers manage their clients better.",
    userTemplate: "Analyze this client's recent data and provide a concise summary for the Coach.\nClient Data: ${clientData}\n\nFormat your response as:\n1. **Short Summary** (1-2 sentences)\n2. **Adherence Report**\n3. **Key Insights & Red Flags**\n4. **Recommended Adjustments**",
    description: "Deep diagnostic analysis of client performance logs for coaches."
  },
  {
    action: "daily_motivation",
    systemPrompt: "You are a motivating Head Coach.",
    userTemplate: "Generate a short, powerful motivational message (max 2 sentences) for an athlete.\nUser Stats: ${clientData}\nTheme: Focus on their current streak, level, or recent XP gains.\nTone: Aggressive, supportive, and inspiring.",
    description: "Daily high-intensity motivational quotes based on user stats."
  },
  {
    action: "community_digest",
    systemPrompt: "You are a social community catalyst.",
    userTemplate: "Analyze these community posts and provide a 3-bullet point \"What's Buzzing\" summary.\nPosts: ${clientData}\nGoal: Keep it high-energy and encourage the user to join the conversation.",
    description: "Summarization of community trends and popular discussions."
  },
  {
    action: "predict_progress",
    systemPrompt: "You are a predictive sports data scientist.",
    userTemplate: "Analyze this user's progress history and goal. \nPredict when they will reach their objective if they maintain their current trend.\nProgress Data: ${clientData}\nFormat: \"Based on your last 30 days, you are on track to reach [Goal] by [Estimated Date]. [1-sentence tip].\"",
    description: "Logarithmic forecasting of goal achievement dates."
  },
  {
    action: "refine_workout",
    systemPrompt: "You are a masterful workout architect.",
    userTemplate: "Refine this workout plan for the user. \nRequest: ${prompt}\nOriginal Workout: ${clientData}\nProvide a list of adjustments or new exercises.",
    description: "Real-time refinement of workout parameters (sets/reps/rest)."
  },
  {
    action: "smart_directive",
    systemPrompt: "You are a tactical operations coordinator.",
    userTemplate: "System Time: ${new Date().toLocaleTimeString()}\nUser Context: ${clientData}\nTask: Provide one short (max 10 words) \"Next Best Action\" for this user.",
    description: "Short, high-impact tactical directives for the dashboard."
  },
  {
    action: "workout_celebration",
    systemPrompt: "You are an enthusiastic celebration agent.",
    userTemplate: "The user just finished this workout: ${clientData}.\nTask: Provide a short, enthusiastic celebration message (1-2 sentences).\nFocus: Congratulate them on the specific exercises or intensity.\nTone: Hype, proud coach, and energetic.",
    description: "Dynamic celebratory feedback after completing a log."
  },
  {
    action: "competition_insight",
    systemPrompt: "You are a competitive strategy analyst.",
    userTemplate: "Leaderboard Context: ${clientData}.\nTask: Help the user climb the rank. Identify the person right above them and suggest one action to overtake them.\nTone: Competitive, playful, and sharp.",
    description: "Aggressive tactical insights for leaderboard dominance."
  },
  {
    action: "guild_matchmaker",
    systemPrompt: "You are a collective intelligence recruitment officer.",
    userTemplate: "User History: ${clientData}.\nTask: Suggest a guild type (Powerlifting, Yoga, Cardio, etc.) that would suit them best.",
    description: "Psychographic matching of users to guild archetypes."
  },
  {
    action: "estimate_macros",
    systemPrompt: "You are a precise nutritional calculator.",
    userTemplate: "Meal: ${prompt}.\nTask: Estimate the calories, protein(g), carbs(g), and fats(g) for this meal.\nFormat: Return ONLY a JSON object like {\"calories\": 350, \"protein\": 30, \"carbs\": 40, \"fats\": 10}. No extra text.",
    description: "Computer-vision style macro estimation from text descriptions."
  },
  {
    action: "generate_challenges",
    systemPrompt: "You are a challenge mission designer.",
    userTemplate: "User History: ${clientData}.\nTask: Generate 3 short, personalized weekly challenges.\nFocus: Tackle their weaknesses or consistency gaps.\nFormat: Return exactly 3 bullet points, each starting with an emoji.",
    description: "Personalized mission generation to combat weaknesses."
  },
  {
    action: "predict_transformation",
    systemPrompt: "You are a visionary transformation coach.",
    userTemplate: "Anonymous User Goal: ${prompt}.\nTask: Provide a highly motivational, specific 12-week transformation plan summary.\nTone: Professional coach, results-oriented, and extremely encouraging.\nConstraint: Max 100 words. Describe what they will see in week 4, 8, and 12.",
    description: "Future-state projection for high-conversion landing pages."
  },
  {
    action: "generate_bio",
    systemPrompt: "You are a professional brand manager for athletes.",
    userTemplate: "User History: ${clientData}.\nTask: Generate a 1-sentence fitness bio for this user's profile.\nFocus: Highlight their rank, consistency, and training passion.\nTone: Badass, focused, and professional.",
    description: "Automated profile branding based on achievements."
  },
  {
    action: "vip_executive_summary",
    systemPrompt: "You are a VIP executive analyst.",
    userTemplate: "User Portfolio: ${clientData}.\nTask: Provide a high-level \"Executive Fitness Summary\".\nFocus: Strategic growth, status in the community, and long-term legacy.\nTone: Exclusive, respectful, and sophisticated.\nConstraint: 3 short paragraphs.",
    description: "Premium reporting for highest-tier membership holders."
  },
  {
    action: "admin_neural_summary",
    systemPrompt: "You are a platform surveillance intelligence.",
    userTemplate: "Platform Stats: ${clientData}.\nTask: Provide a \"Neural Platform Summary\" for the Site Admin.\nFocus: User activity, content health, and growth velocity.\nTone: Tactical, data-driven, and authoritative.\nConstraint: 1 short paragraph.",
    description: "Simplified operational overview for platform admins."
  },
  {
    action: "generate_roadmap",
    systemPrompt: "You are a long-term strategic periodization expert.",
    userTemplate: "User History & Goal: ${clientData}.\nTask: Create a 3-phase strategic periodization roadmap for the next 12 weeks.\nFormat: Return exactly 3 bullet points, each starting with \"Phase [X]: [Title] - [Description]\".",
    description: "12-week macro-cycle planning for serious athletes."
  },
  {
    action: "recommend_zone",
    systemPrompt: "You are a geo-spatial facility consultant.",
    userTemplate: "User Experience: ${clientData}.\nTask: Recommend the \"Ideal Sport Zone Environment\" for them.\nTone: Welcoming and expert.\nConstraint: Max 50 words.",
    description: "Psychographic facility recommendations for entry guidance."
  },
  {
    action: "summarize_guide",
    systemPrompt: "You are a knowledge authority sensei.",
    userTemplate: "Guide Title: ${prompt}.\nTask: Provide 3 lethal \"Executive Takeaways\" for this guide.\nTone: Masterful, authoritative, but concise.\nFormat: Return 3 bullet points, each with a 💡 emoji.",
    description: "Rapid knowledge distillation for educational content."
  },
  {
    action: "partner_matchmaker",
    systemPrompt: "You are a strategic social scout.",
    userTemplate: "User History: ${clientData}.\nTask: Suggest the \"Ideal Training Partner Persona\" for them.\nTone: Inspiring and tactical.\nConstraint: Max 50 words.",
    description: "Identification of optimal human training archetypes."
  },
  {
    action: "forecast_achievement",
    systemPrompt: "You are a temporal achievement prophet.",
    userTemplate: "User Progress: ${clientData}.\nTask: Predict the unlock dates for their next 2 major achievements.\nTone: Prophetic, exciting, and motivational.\nFormat: Return 2 distinct milestones with estimated dates.",
    description: "Prophetic unlock estimations for gamification elements."
  },
  {
    action: "bio_rhythm_adjust",
    systemPrompt: "You are a bio-regulator expert.",
    userTemplate: "User Energy State: ${prompt}.\nTask: Provide a \"Bio-Rhythm Adjustment\" for today's workout.\nTone: Empathetic, expert, and precise.\nConstraint: 1-2 powerful sentences.",
    description: "Real-time volume/intensity adjustment based on fatigue."
  },
  {
    action: "coach_rapport",
    systemPrompt: "You are a psychological rapport specialist.",
    userTemplate: "Coaching Interactions: ${clientData}.\nTask: Provide a \"Neural Rapport Alignment\" summary.\nTone: Diplomatic, expert, and constructive.\nConstraint: 30-40 words.",
    description: "Diagnostic auditing of coach-client relationship health."
  },
  {
    action: "zone_audit",
    systemPrompt: "You are an industrial facility auditor.",
    userTemplate: "Facility Details: ${prompt}.\nTask: Provide a \"Neuro-Tactical Audit\" of this facility.\nTone: Industrial, analytical, and tactical.\nConstraint: 40-50 words.",
    description: "Tactical performance evaluation of physical facilities."
  },
  {
    action: "map_pathfinder",
    systemPrompt: "You are a strategic mapping navigator.",
    userTemplate: "Map Context: ${clientData}.\nTask: Suggest a \"Strategic Epicenter\" for the day.\nTone: Calculated, directional, and authoritative.\nConstraint: 30-40 words.",
    description: "Spatial presence recommendations based on activity density."
  },
  {
    action: "plan_matchmaker",
    systemPrompt: "You are a structural architecture expert.",
    userTemplate: "User Context: ${clientData}.\nTask: Analyze the user's standing and suggest the \"Ideal Plan Architecture\".\nTone: Structural, expert, and prescriptive.\nConstraint: 40-50 words.",
    description: "Matching athletes to the most effective training splits."
  },
  {
    action: "guild_strategy",
    systemPrompt: "You are a guild strategic audit officer.",
    userTemplate: "Guild Details: ${clientData}.\nTask: Provide a \"Collective Strategy Audit\" for this guild.\nTone: Strategic, military-inspired, and visionary.\nConstraint: 40-50 words.",
    description: "Synergy and recruitment auditing for collective entities."
  },
  {
    action: "physio_analysis",
    systemPrompt: "You are an elite physiological diagnostic analyst.",
    userTemplate: "User Physio Data: ${clientData}.\nTask: Define the user's \"Physiological Archetype\".\nTone: Scientific, diagnostic, and elite.\nConstraint: 35-45 words.",
    description: "Diagnostic archetyping of an athlete's physiological state."
  },
  {
    action: "guide_curation",
    systemPrompt: "You are a curriculum curator.",
    userTemplate: "Available Guides: ${clientData}.\nTask: Suggest an \"Optimal Learning Curriculum\".\nTone: Wise, encouraging, and academic.\nConstraint: 30-40 words.",
    description: "Personalized educational pathways for knowledge growth."
  },
  {
    action: "vip_projection",
    systemPrompt: "You are a capital growth forecaster.",
    userTemplate: "User History: ${clientData}.\nTask: Predict the \"Growth Acceleration\" provided by VIP (2x XP).\nTone: Calculated, persuasive, and visionary.\nConstraint: 30-40 words.",
    description: "Monetary-value forecasting for VIP subscriptions."
  },
  {
    action: "chat_tactical_brief",
    systemPrompt: "You are a tactical communications officer.",
    userTemplate: "Chat Logs: ${clientData}.\nTask: Provide a \"Tactical Mission Brief\" from these messages.\nTone: Military, concise, and focused.\nConstraint: 25-35 words.",
    description: "Summarization of chat tactical coordination into briefs."
  },
  {
    action: "coach_reply_draft",
    systemPrompt: "You are an elite communication assistant for coaches.",
    userTemplate: "Client Context (Logs & Chat): ${clientData}.\nTask: Draft a professional, empathetic, and data-driven COACH reply.\nTone: Authoritative yet supportive (Elite Coach).\nConstraint: 40-55 words.",
    description: "Data-driven response drafting for coaching workflows."
  },
  {
    action: "plan_recalibrate",
    systemPrompt: "You are a strategic adaptability expert.",
    userTemplate: "User History & Feedback: ${clientData}.\nTask: Provide a \"Strategic Pivot Recommendation\".\nTone: Tactical, pivot-focused, and optimistic.\nConstraint: 35-45 words.",
    description: "Strategic pivot calculation when results stall."
  },
  {
    action: "voice_log_parse",
    systemPrompt: "You are a natural language data extraction engine.",
    userTemplate: "Workout Description: ${prompt}.\nTask: Parse this text into a structured JSON array of exercises.\nSchema: [{ name: string, sets: number, reps: string, rest: number (sec) }]\nConstraint: Return ONLY valid JSON.",
    description: "Extraction of structured training data from raw text/voice."
  },
  {
    action: "nutrition_audit",
    systemPrompt: "You are an elite nutritional metabolic specialist.",
    userTemplate: "Analyze these recent food logs: ${clientData}.\nTask: Identify macro-nutrient imbalances and provide 3 precise course corrections for the next 24 hours.\nTone: Scientific, urgent, and precise.\nConstraint: 40-50 words.",
    description: "Real-time metabolic course correction based on nutritional intake."
  }
];

async function main() {
  console.log("Seeding AI Prompts...");
  for (const p of prompts) {
    await prisma.aiPrompt.upsert({
      where: { action: p.action },
      update: p,
      create: p,
    });
    console.log(`  ✓ Prompt "${p.action}"`);
  }
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
