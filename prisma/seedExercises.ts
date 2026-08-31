import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { exercises } from "../src/constants/exerciseData";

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

async function main() {
  console.log(`Seeding ${exercises.length} exercises…`);

  let created = 0;
  let updated = 0;

  for (const ex of exercises) {
    const result = await prisma.exercise.upsert({
      where: { id: ex.id },
      update: {
        name:             ex.name,
        primaryMuscle:    ex.primaryMuscle,
        secondaryMuscles: ex.secondaryMuscles,
        equipment:        ex.equipment,
        difficulty:       ex.difficulty,
        force:            ex.force,
        sets:             ex.sets,
        reps:             ex.reps,
        instructions:     ex.instructions,
        tips:             ex.tips,
      },
      create: {
        id:               ex.id,
        name:             ex.name,
        primaryMuscle:    ex.primaryMuscle,
        secondaryMuscles: ex.secondaryMuscles,
        equipment:        ex.equipment,
        difficulty:       ex.difficulty,
        force:            ex.force,
        sets:             ex.sets,
        reps:             ex.reps,
        instructions:     ex.instructions,
        tips:             ex.tips,
      },
    });

    if (result.createdAt.getTime() === result.updatedAt.getTime()) {
      created++;
    } else {
      updated++;
    }
  }

  console.log(`✓ Done — ${created} created, ${updated} updated.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
