const fs = require('fs');

const dashTranslations = [
  { key: "dashboard.dayStreak", descEng: "Day Streak", descFr: "Jour de Série", descAr: "أيام التوالي" },
  { key: "dashboard.totalXp", descEng: "Total XP", descFr: "XP Total", descAr: "إجمالي نقاط الخبرة" },
  { key: "dashboard.currentLevel", descEng: "Current Level", descFr: "Niveau Actuel", descAr: "المستوى الحالي" },
  { key: "dashboard.workoutsThisWeek", descEng: "Workouts This Week", descFr: "Entraînements cette semaine", descAr: "تدريبات هذا الأسبوع" },
  { key: "dashboard.welcomeMsg", descEng: "Welcome back, {{name}}!", descFr: "Bon retour, {{name}} !", descAr: "مرحبًا بعودتك، {{name}}!" },
  { key: "dashboard.welcomeSubMsg", descEng: "Track your progress, train with AI, and level up your fitness", descFr: "Suivez vos progrès, entraînez-vous avec l'IA", descAr: "تتبع تقدمك وتدرب مع الذكاء الاصطناعي" },
  { key: "dashboard.rank", descEng: "{{rank}} Rank", descFr: "Rang {{rank}}", descAr: "رتبة {{rank}}" },
  { key: "dashboard.logProgress", descEng: "Log Progress", descFr: "Enregistrer les Progrès", descAr: "تسجيل التقدم" },
  { key: "dashboard.weeklyPerformance", descEng: "Weekly Performance", descFr: "Performance Hebdomadaire", descAr: "الأداء الأسبوعي" },
  { key: "dashboard.workoutGoal", descEng: "Workout Goal", descFr: "Objectif d'Entraînement", descAr: "هدف التدريب" },
  { key: "dashboard.sessions", descEng: "sessions", descFr: "séances", descAr: "جلسات" },
  { key: "dashboard.weeklyTrend", descEng: "Weekly Trend", descFr: "Tendance Hebdomadaire", descAr: "الاتجاه الأسبوعي" },
  { key: "dashboard.consistencyScore", descEng: "Consistency Score", descFr: "Score de Régularité", descAr: "درجة الانتظام" },
  { key: "dashboard.recentXp", descEng: "Recent XP", descFr: "XP Récente", descAr: "أحدث نقاط الخبرة" },
  { key: "dashboard.startTrainingEarnXp", descEng: "Start training to earn XP!", descFr: "Commencez à vous entraîner pour gagner de l'XP !", descAr: "ابدأ التدريب لكسب نقاط الخبرة!" },
  { key: "dashboard.aiCoachDesc", descEng: "Get AI feedback on your form", descFr: "Obtenez des retours de l'IA sur votre posture", descAr: "احصل على ملاحظات الذكاء الاصطناعي على وضعيتك" },
  { key: "dashboard.joinGuild", descEng: "Join a Guild", descFr: "Rejoindre une Guilde", descAr: "الانضمام إلى نقابة" },
  { key: "dashboard.yourGuild", descEng: "Your Guild", descFr: "Votre Guilde", descAr: "نقابتك" },
  { key: "dashboard.teamUp", descEng: "Team up with athletes", descFr: "Faites équipe avec des athlètes", descAr: "تعاون مع رياضيين" },
  { key: "dashboard.leaderboardsDesc", descEng: "See top athletes & guilds", descFr: "Voir les meilleurs athlètes et guildes", descAr: "شاهد أفضل الرياضيين والنقابات" },
  { key: "dashboard.achievementsDesc", descEng: "Track your accomplishments", descFr: "Suivez vos accomplissements", descAr: "تتبع إنجازاتك" },
  { key: "dashboard.trainingMap", descEng: "Training Map", descFr: "Carte d'Entraînement", descAr: "خريطة التدريب" },
  { key: "dashboard.findGyms", descEng: "Find gyms and training spots", descFr: "Trouver des salles de sport", descAr: "العثور على صالات رياضية" }
];

const targetPath = ".\\src\\actions\\translations.ts";
let content = fs.readFileSync(targetPath, "utf-8");

const regexContent = /const initialTranslations = \[([\s\S]*?)\];/m;

const existingMatch = content.match(regexContent);
let existingBlock = existingMatch ? existingMatch[1] : "";

let newArrayStr = "const initialTranslations = [\n" + (existingBlock ? existingBlock.trim() + ",\n" : "");

dashTranslations.forEach(t => {
  if (!existingBlock.includes(`"${t.key}"`)) {
    newArrayStr += `  { key: "${t.key}", descEng: "${t.descEng.replace(/"/g, '\\"')}", descFr: "${t.descFr.replace(/"/g, '\\"')}", descAr: "${t.descAr.replace(/"/g, '\\"')}" },\n`;
  }
});
newArrayStr += "];";

const newContent = content.replace(regexContent, newArrayStr);
fs.writeFileSync(targetPath, newContent);

console.log("Dashboard translations injected.");
