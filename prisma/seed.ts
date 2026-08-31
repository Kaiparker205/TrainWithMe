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

const plans = [
  {
    slug: "free",
    nameAr: "الخطة المجانية",
    nameFr: "Plan Gratuit",
    nameEng: "Free Plan",
    monthlyPriceUsd: 0,
    yearlyPriceUsd: 0,
    stripeProductId: null,
    stripePriceIdMonthly: null,
    stripePriceIdYearly: null,
    stripeMode: "subscription",
    isPopular: false,
    isActive: true,
    order: 0,
    link: "/auth",
    ctaAr: "ابدأ مجاناً",
    ctaFr: "Commencer",
    ctaEng: "Get Started",
    features: [
      { descAr: "مجتمع المتدربين", descFr: "Communauté d'athlètes", descEng: "Athlete community", order: 0 },
      { descAr: "مناطق تدريب أساسية", descFr: "Zones de base", descEng: "Basic training zones", order: 1 },
      { descAr: "تحديات أسبوعية", descFr: "Défis hebdomadaires", descEng: "Weekly challenges", order: 2 },
      { descAr: "تتبع التقدم", descFr: "Suivi de progression", descEng: "Progress tracking", order: 3 },
      { descAr: "مدرب ذكاء اصطناعي محدود", descFr: "Coach IA limité", descEng: "AI coach (limited)", order: 4 },
    ],
  },
  {
    slug: "pro",
    nameAr: "الخطة الاحترافية",
    nameFr: "Plan Pro",
    nameEng: "Pro Plan",
    monthlyPriceUsd: 19.99,
    yearlyPriceUsd: 191.90,
    stripeProductId: "prod_TwVS1bhpt0R6lu",
    stripePriceIdMonthly: "price_1SycRML1PLIDHcON0gVTP8sX",
    stripePriceIdYearly: null,
    stripeMode: "subscription",
    isPopular: true,
    isActive: true,
    order: 1,
    link: "/vip",
    ctaAr: "اشترك بالباقة الاحترافية",
    ctaFr: "Passer en Pro",
    ctaEng: "Go Pro",
    features: [
      { descAr: "كل ميزات الخطة المجانية", descFr: "Tout le plan gratuit", descEng: "Everything in Free", order: 0 },
      { descAr: "جميع خطط التدريب", descFr: "Tous les plans d'entraînement", descEng: "All training plans", order: 1 },
      { descAr: "مدرب ذكاء اصطناعي غير محدود", descFr: "Coach IA illimité", descEng: "Unlimited AI coaching", order: 2 },
      { descAr: "مطابقة ذات أولوية", descFr: "Matching prioritaire", descEng: "Priority matching", order: 3 },
      { descAr: "تحديات حصرية", descFr: "Défis exclusifs", descEng: "Exclusive challenges", order: 4 },
      { descAr: "تحليلات متقدمة", descFr: "Analyses avancées", descEng: "Advanced analytics", order: 5 },
    ],
  },
  {
    slug: "vip",
    nameAr: "خطة VIP",
    nameFr: "Plan VIP",
    nameEng: "VIP Plan",
    monthlyPriceUsd: 9.99,
    yearlyPriceUsd: 95.90,
    stripeProductId: "prod_U72pLIob2XRbtr",
    stripePriceIdMonthly: "price_1T8ojgL1PLIDHcONfhRX3MuD",
    stripePriceIdYearly: null,
    stripeMode: "subscription",
    isPopular: false,
    isActive: true,
    order: 2,
    link: "/vip",
    ctaAr: "انضم إلى VIP",
    ctaFr: "Rejoindre VIP",
    ctaEng: "Join VIP",
    features: [
      { descAr: "شارة VIP وتصميم ذهبي", descFr: "Badge VIP & style doré", descEng: "VIP badge & gold profile styling", order: 0 },
      { descAr: "بدون إعلانات", descFr: "Sans publicités", descEng: "Ad-free experience", order: 1 },
      { descAr: "رسائل ذات أولوية للمدربين", descFr: "Messagerie prioritaire", descEng: "Priority messaging to coaches", order: 2 },
      { descAr: "محتوى VIP حصري", descFr: "Contenu VIP exclusif", descEng: "Exclusive VIP training plans", order: 3 },
      { descAr: "وصول مبكر للميزات الجديدة", descFr: "Accès anticipé", descEng: "Early access to new features", order: 4 },
      { descAr: "مضاعفة XP ×2 على جميع الأنشطة", descFr: "Boost XP ×2", descEng: "2x XP boost on all activities", order: 5 },
    ],
  },
  {
    slug: "verified_badge",
    nameAr: "شارة التحقق",
    nameFr: "Badge Vérifié",
    nameEng: "Verified Badge",
    monthlyPriceUsd: 4.99,
    yearlyPriceUsd: 0,
    stripeProductId: null,
    stripePriceIdMonthly: "price_1T8oleL1PLIDHcONe3cn9drz",
    stripePriceIdYearly: null,
    stripeMode: "payment",
    isPopular: false,
    isActive: true,
    order: 3,
    link: "/vip",
    ctaAr: "احصل على التحقق",
    ctaFr: "Se faire vérifier",
    ctaEng: "Get Verified",
    features: [
      { descAr: "علامة تحقق زرقاء على ملفك الشخصي", descFr: "Coche bleue vérifiée sur votre profil", descEng: "Blue verified checkmark on your profile", order: 0 },
      { descAr: "حالة موثوقة عبر المنصة", descFr: "Statut de confiance sur la plateforme", descEng: "Trusted status across the platform", order: 1 },
      { descAr: "تميّز في نتائج البحث", descFr: "Démarquez-vous dans les résultats", descEng: "Stand out in search results", order: 2 },
    ],
  },
];

const NAMES = [
  "John Smith", "Emma Wilson", "Ahmed Hassan", "Fatima Zahra", "Lucas Bernard", "Chloé Petit",
  "David Miller", "Olivia Taylor", "Mohamed Ali", "Leila Amrani", "Thomas Dubois", "Léa Robert",
  "James Anderson", "Sophia Thomas", "Youssef Mansour", "Salma Bennani", "Nicolas Richard", "Manon Durand",
  "Robert Jackson", "Isabella White", "Omar Farouk", "Amira Zaki", "Antoine Leroy", "Camille Moreau",
  "William Harris", "Charlotte Martin", "Khalid Ibrahim", "Nour El Houda", "Julien Simon", "Sarah Laurent",
  "Michael Brown", "Emily Davis", "Karim Belkacem", "Ines Rahmani", "Maxime Girard", "Alice Mercier",
  "Daniel Garcia", "Mia Rodriguez", "Sami Jaber", "Dina Salim", "Hugo Faure", "Clara Blanc",
  "Joseph Lee", "Aria Walker", "Hassan Mahmoud", "Layla Osman", "Adrien Bonnet", "Eva Garnier"
];

const EXERCISES = ["Bench Press", "Squat", "Deadlift", "Overhead Press", "Barbell Row", "Pull Ups", "Dips", "Lunge", "Plank", "Burpees"];
const MEALS = ["Chicken & Rice", "Oatmeal with Berries", "Greek Yogurt", "Steak & Sweet Potato", "Salmon & Asparagus", "Protein Shake", "Quinoa Salad"];

async function main() {
  console.log("🚀 STARTING MASSIVE SEEDING...");

  // --- Category A: Lookup & Config ---
  console.log("Seeding Ranks & Milestones...");
  const rankIds = [];
  for (const r of [
    { name: "Bronze", minLevel: 1 },
    { name: "Silver", minLevel: 10 },
    { name: "Gold", minLevel: 25 },
    { name: "Platinum", minLevel: 50 },
    { name: "Diamond", minLevel: 100 }
  ]) {
    const res = await prisma.rank.upsert({ where: { name: r.name }, update: r, create: r });
    rankIds.push(res.id);
  }

  await prisma.xPMilestone.upsert({ where: { threshold: 1000 }, update: {}, create: { threshold: 1000, bonusXP: 500 } });
  await prisma.streakMilestone.upsert({ where: { dayThreshold: 7 }, update: {}, create: { dayThreshold: 7, rewardDescription: "Week Warrior", bonusXp: 200 } });

  console.log("Seeding Sport Zones...");
  const zoneIds = [];
  for (const z of [
    { name: "Fitness", category: "fitness" },
    { name: "Combat", category: "combat_sports" },
    { name: "Outdoor", category: "outdoor_sports" },
    { name: "Team", category: "team_sports" }
  ]) {
    const res = await prisma.sportZone.upsert({ where: { name: z.name }, update: z, create: z });
    zoneIds.push(res.id);
  }

  console.log("Seeding Avatar Items...");
  const avatarItemIds = [];
  for (const cat of ["HAIR", "SHIRT", "PANTS", "SHOES"]) {
    const item = await prisma.avatarItem.create({
      data: { name: `${cat} Standard`, category: cat, modelUrl: `/assets/models/avatar/${cat.toLowerCase()}.glb` }
    });
    avatarItemIds.push(item.id);
  }

  // --- Category B: Identity ---
  console.log(`Seeding ${NAMES.length} Users...`);
  const userIds = [];
  for (let i = 0; i < NAMES.length; i++) {
    const email = `user${i}@train.app`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name: NAMES[i],
        email,
        password: "hashed_password",
        profile: {
          create: {
            isCoach: i < 10,
            xp: Math.floor(Math.random() * 5000),
            level: Math.floor(Math.random() * 20) + 1,
            rankId: rankIds[i % rankIds.length],
            bio: "Passionate about fitness and growth."
          }
        },
        roles: { create: { role: "USER" } },
        avatar: { create: { equippedShirtId: avatarItemIds[1] } }
      }
    });
    userIds.push(user.id);
  }

  // --- Category C: Training & Plans ---
  console.log("Seeding Plans & Coaching Data...");
  const coachIds = userIds.slice(0, 10);
  const clientIds = userIds.slice(10, 30);
  
  for (const coachId of coachIds) {
    // Portfolio
    await prisma.coachPortfolio.create({
      data: { coachId, title: "Body Transformation", category: "Transformation", imageUrl: "https://picsum.photos/400/300" }
    });

    // Training Plan
    const plan = await prisma.trainingPlan.create({
      data: {
        title: "Advanced Muscle Build",
        description: "A 4-week heavy lifting program.",
        coachId,
        exercises: {
          create: [
            { name: "Bench Press", sets: 4, reps: "8-10", order: 1 },
            { name: "Deadlift", sets: 3, reps: "5", order: 2 }
          ]
        }
      }
    });

    // Assigned Clients
    for (const clientId of clientIds.slice(0, 2)) {
      await prisma.coachClient.upsert({
        where: { coachId_clientId: { coachId, clientId } },
        update: {},
        create: { coachId, clientId, planId: plan.id, status: "ACTIVE" }
      });
      
      // Reviews
      await prisma.coachReview.create({
        data: { coachId, reviewerId: clientId, rating: 5, comment: "Amazing coach, very helpful!" }
      });
    }
  }

  // --- Category D: Social & Feed ---
  console.log("Seeding Social Content & User Flows...");
  const guildNames = ["Powerlifters", "Endurance Pro", "Boxing Club", "Yoga Spirit", "HIIT Masters"];
  const guildIds = [];
  for (const gn of guildNames) {
    const g = await prisma.guild.upsert({ where: { name: gn }, update: {}, create: { name: gn, level: 5, xp: 2000 } });
    guildIds.push(g.id);
  }

  // User Follows (User Flows)
  console.log("Seeding User Follows...");
  for (let i = 0; i < 100; i++) {
    const f1 = userIds[Math.floor(Math.random() * userIds.length)];
    const f2 = userIds[Math.floor(Math.random() * userIds.length)];
    if (f1 !== f2) {
      await prisma.userFollow.upsert({
        where: { followerId_followingId: { followerId: f1, followingId: f2 } },
        update: {},
        create: { followerId: f1, followingId: f2 }
      }).catch(() => {}); // Ignore duplicates
    }
  }

  // Guild Guides & Events
  console.log("Seeding Guild Content...");
  for (const gId of guildIds) {
    await prisma.guildGuide.create({
      data: {
        guildId: gId,
        authorId: userIds[Math.floor(Math.random() * 10)],
        title: "How to maximize your gains",
        content: "Consistency and nutrition are the two pillars of success...",
        comments: {
          create: [
            { userId: userIds[11], content: "Great guide! Very helpful." },
            { userId: userIds[12], content: "I have a question about the nutrition part." }
          ]
        }
      }
    });

    await prisma.guildEvent.create({
      data: {
        guildId: gId,
        title: "Weekly Group Workout",
        description: "Join us for a high-intensity session!",
        startTime: new Date(Date.now() + 86400000),
        participants: {
          create: userIds.slice(10, 15).map(id => ({ userId: id }))
        }
      }
    });
  }

  // Posts & Comments
  for (let i = 0; i < 50; i++) {
    const uId = userIds[Math.floor(Math.random() * userIds.length)];
    const post = await prisma.communityPost.create({
      data: {
        userId: uId,
        content: `Day ${i + 1} of my training journey! Feeling strong. #fitness`,
        zoneId: zoneIds[Math.floor(Math.random() * zoneIds.length)],
        likes: { create: { userId: userIds[(i + 1) % userIds.length] } }
      }
    });
    
    // More comments
    for (let j = 0; j < 3; j++) {
      await prisma.postComment.create({
        data: { postId: post.id, userId: userIds[(i + j + 2) % userIds.length], content: "Keep going! Inspiring work." }
      });
    }
  }

  // --- Category E: Gamification ---
  console.log("Seeding Achievements...");
  const achievementNames = ["First Workout", "Early Bird", "Night Owl", "Heavy Lifter", "Social Butterfly"];
  for (const name of achievementNames) {
    const ach = await prisma.achievement.upsert({
      where: { name },
      update: {},
      create: { name, category: "Workout", xp_reward: 100 }
    });
    
    // Randomly assign to users
    for (const uId of userIds.slice(0, 20)) {
      if (Math.random() > 0.5) {
        await prisma.userAchievement.upsert({
          where: { userId_achievementId: { userId: uId, achievementId: ach.id } },
          update: {},
          create: { userId: uId, achievementId: ach.id }
        });
      }
    }
  }

  // --- Category F: Logs & Activity ---
  console.log("Seeding Logs & Activity History...");
  for (const uId of userIds.slice(0, 20)) {
    // Workout Logs
    const log = await prisma.workoutLog.create({
      data: {
        userId: uId,
        title: "Morning Session",
        exercises: {
          create: [
            { name: "Squats", sets: 3, reps: "12", order: 1 },
            { name: "Pull-ups", sets: 3, reps: "10", order: 2 }
          ]
        }
      }
    });

    // Food Logs
    await prisma.foodEntry.create({
      data: { userId: uId, name: "Chicken Breast", calories: 300, protein: 60, mealTime: "Lunch" }
    });

    // Progress
    await prisma.userProgress.create({
      data: { userId: uId, category: "weight", value: 75.5, unit: "kg" }
    });

    // AI Analysis Mocks
    const video = await prisma.trainingVideo.create({
      data: { userId: uId, videoUrl: "https://example.com/video.mp4", title: "Squat Form Check" }
    });
    await prisma.aIAnalysis.create({
      data: { videoId: video.id, overallScore: 85, formScore: 90, feedback: "Keep your back straight and depth is good." }
    });
  }

  // --- Category G: System & Misc ---
  console.log("Seeding System Config...");
  await prisma.appSetting.upsert({ where: { key: "maintenance_mode" }, update: {}, create: { key: "maintenance_mode", value: "false" } });
  await prisma.exchangeRate.upsert({ where: { currency: "MAD" }, update: { rate: 10.1 }, create: { currency: "MAD", rate: 10.1 } });
  await prisma.exchangeRate.upsert({ where: { currency: "EUR" }, update: { rate: 0.92 }, create: { currency: "EUR", rate: 0.92 } });

  // --- Category H: Challenges & Partners ---
  console.log("Seeding Challenges & Partners...");
  await prisma.weeklyChallenge.create({
    data: {
      title: "10k Steps Daily",
      description: "Walk 10,000 steps every day this week.",
      type: "STEPS",
      targetValue: 70000,
      xpReward: 500,
      startDate: new Date(),
      endDate: new Date(Date.now() + 604800000),
      isActive: true,
      guildEntries: {
        create: guildIds.map(gId => ({ guildId: gId, score: Math.random() * 50000 }))
      }
    }
  });

  for (let i = 0; i < 10; i++) {
    const u1 = userIds[Math.floor(Math.random() * userIds.length)];
    const u2 = userIds[Math.floor(Math.random() * userIds.length)];
    if (u1 !== u2) {
      await prisma.trainingPartner.upsert({
        where: { user1Id_user2Id: { user1Id: u1, user2Id: u2 } },
        update: {},
        create: { user1Id: u1, user2Id: u2, status: "ACCEPTED" }
      }).catch(() => {});
    }
  }

  // --- Category I: AI Prompts ---
  console.log("Seeding AI Prompts...");
  await prisma.aiPrompt.upsert({
    where: { action: "daily_motivation" },
    update: {},
    create: {
      action: "daily_motivation",
      systemPrompt: "You are a motivating fitness coach.",
      userTemplate: "Give a motivational quote for someone who likes ${clientData}."
    }
  });

  console.log("✅ ALL MODELS SEEDED SUCCESSFULLY!");
}

main()
  .catch(e => { console.error("❌ Seed Failed:", e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
