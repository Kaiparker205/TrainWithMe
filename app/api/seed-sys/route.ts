import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

const initialTranslations = [
  { key: "nav.dashboard", descEng: "Dashboard", descFr: "Tableau de Bord", descAr: "لوحة القيادة" },
  { key: "nav.aiCoach", descEng: "AI Coach", descFr: "Coach IA", descAr: "مدرب الذكاء الاصطناعي" },
  { key: "nav.zones", descEng: "Training Zones", descFr: "Zones d'Entraînement", descAr: "مناطق التدريب" },
  { key: "nav.plans", descEng: "Training Plans", descFr: "Plans d'Entraînement", descAr: "خطط التدريب" },
  { key: "nav.coaches", descEng: "Coaches", descFr: "Coachs", descAr: "المدربين" },
  { key: "nav.coachDashboard", descEng: "Coach Portal", descFr: "Portail Coach", descAr: "بوابة المدرب" },
  { key: "nav.guilds", descEng: "Guilds", descFr: "Guildes", descAr: "النقابات" },
  { key: "nav.challenges", descEng: "Challenges", descFr: "Défis", descAr: "التحديات" },
  { key: "nav.community", descEng: "Community", descFr: "Communauté", descAr: "المجتمع" },
  { key: "nav.leaderboards", descEng: "Leaderboards", descFr: "Classements", descAr: "رواد الترتيب" },
  { key: "nav.achievements", descEng: "Achievements", descFr: "Succès", descAr: "الإنجازات" },
  { key: "nav.progress", descEng: "My Progress", descFr: "Mes Progrès", descAr: "تقدمي" },
  { key: "nav.map", descEng: "Map", descFr: "Carte", descAr: "الخريطة" },
  { key: "nav.profile", descEng: "Profile", descFr: "Profil", descAr: "الملف الشخصي" },
  { key: "nav.admin", descEng: "Admin Panel", descFr: "Panel Admin", descAr: "لوحة الإدارة" },
  { key: "nav.signOut", descEng: "Sign Out", descFr: "Déconnexion", descAr: "تسجيل الخروج" },
];

export async function GET() {
  try {
    console.log("Seeding translations via API...");
    for (const item of initialTranslations) {
      await prisma.traduction.upsert({
        where: { key: item.key },
        update: {},
        create: item,
      });
    }

    const email = "admin@trainwithme.com";
    const password = "123";
    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await prisma.user.upsert({
      where: { email },
      update: { password: hashedPassword },
      create: {
        email,
        password: hashedPassword,
        profile: {
          create: {
            name: "Super Admin",
            xp: 9999,
            level: 99,
          },
        },
        roles: {
          create: {
            role: "SUPER_ADMIN",
          },
        },
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: "System seeded successfully", 
      admin: email 
    });
  } catch (error: any) {
    console.error("Seed API error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
