const fs = require('fs');

const commTranslations = [
  { key: "community.title", descEng: "Community", descFr: "Communauté", descAr: "المجتمع" },
  { key: "community.subtitle", descEng: "Share updates, celebrate achievements, and connect with athletes", descFr: "Partagez des mises à jour, célébrez vos succès et connectez-vous avec des athlètes", descAr: "شارك التحديثات واحتفل بالإنجازات وتواصل مع الرياضيين" },
  { key: "community.tabSportZones", descEng: "Sport Zones", descFr: "Zones de Sport", descAr: "المناطق الرياضية" },
  { key: "community.tabMyGuild", descEng: "My Guild", descFr: "Ma Guilde", descAr: "نقابتي" },
  { key: "community.selectZone", descEng: "Select zone", descFr: "Sélectionner une zone", descAr: "حدد منطقة" },
  { key: "community.noPostsYet", descEng: "No posts yet. Be the first to share something!", descFr: "Aucun message. Soyez le premier à partager !", descAr: "لا توجد منشورات حتى الآن. كن أول من يشارك شيئًا!" },
  { key: "community.noGuildPostsYet", descEng: "No guild posts yet. Start a conversation with your guildmates!", descFr: "Aucun message de guilde. Lancez une conversation !", descAr: "لا توجد منشورات للنقابة حتى الآن. ابدأ محادثة مع زملائك!" }
];

const targetPath = ".\\src\\actions\\translations.ts";
let content = fs.readFileSync(targetPath, "utf-8");

const regexContent = /const initialTranslations = \[([\s\S]*?)\];/m;

const existingMatch = content.match(regexContent);
let existingBlock = existingMatch ? existingMatch[1] : "";

let newArrayStr = "const initialTranslations = [\n" + (existingBlock ? existingBlock.trim() + ",\n" : "");

commTranslations.forEach(t => {
  if (!existingBlock.includes(`"${t.key}"`)) {
    newArrayStr += `  { key: "${t.key}", descEng: "${t.descEng.replace(/"/g, '\\"')}", descFr: "${t.descFr.replace(/"/g, '\\"')}", descAr: "${t.descAr.replace(/"/g, '\\"')}" },\n`;
  }
});
newArrayStr += "];";

const newContent = content.replace(regexContent, newArrayStr);
fs.writeFileSync(targetPath, newContent);

console.log("Community translations injected.");
