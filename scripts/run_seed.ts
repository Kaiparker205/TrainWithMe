import { seedTranslations } from "../actions/translations";

async function run() {
  console.log("Seeding translations...");
  const result = await seedTranslations();
  console.log(result);
  process.exit(0);
}

run();
