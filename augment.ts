import Groq from "groq-sdk";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function main() {
  const content = fs.readFileSync("src/constants/exerciseData.ts", "utf-8");
  
  const match = content.match(/const rawExercises: Omit<Exercise, "video">\[\] = (\[[\s\S]*?\]);\n\nconst EXERCISE_VIDEOS/);
  if (!match) {
    console.error("Could not find rawExercises array");
    return;
  }
  
  const rawExercisesStr = match[1];
  console.log("Found rawExercises, length:", rawExercisesStr.length);
  
  const prompt = `
  You are an expert personal trainer. I will provide a TypeScript array of exercises. 
  For EACH exercise, I want you to significantly expand the 'instructions' and 'tips' arrays.
  - instructions: Make them very detailed, step-by-step. Include details on stance, limb positioning, breathing, and movement execution.
  - tips: Add professional advice, form cues, and common mistakes to avoid.
  
  Return ONLY a JSON array containing objects with { id, instructions, tips } for every exercise provided.
  Do not change the IDs. Ensure it is valid JSON. ONLY output the JSON, no markdown formatting.
  
  Exercises:
  ${rawExercisesStr}
  `;
  
  try {
    console.log("Sending to Groq...");
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      temperature: 0.1,
    });
    
    let text = chatCompletion.choices[0].message.content || "";
    // Clean up markdown block if present
    if (text.startsWith("\`\`\`")) {
      text = text.replace(/^\`\`\`(json)?\n/, "").replace(/\n\`\`\`$/, "");
    }
    
    const updated = JSON.parse(text);
    
    let newContent = content;
    for (const update of updated) {
      const regex = new RegExp("(id:\\s*\"" + update.id + "\"[\\s\\S]*?instructions:\\s*\\[)([\\s\\S]*?)(\\],\\s*tips:\\s*\\[)([\\s\\S]*?)(\\]\\s*,?)", "g");
      newContent = newContent.replace(regex, (m, p1, p2, p3, p4, p5) => {
        const newInstructions = update.instructions.map((i: string) => "\"" + i.replace(/"/g, '\\"') + "\"").join(",\\n      ");
        const newTips = update.tips.map((t: string) => "\"" + t.replace(/"/g, '\\"') + "\"").join(",\\n      ");
        return p1 + "\\n      " + newInstructions + "\\n    " + p3 + "\\n      " + newTips + "\\n    " + p5;
      });
    }
    
    fs.writeFileSync("src/constants/exerciseData.ts", newContent);
    console.log("Updated exerciseData.ts successfully with " + updated.length + " exercises!");
  } catch (e) {
    console.error("Error:", e);
  }
}

main();
