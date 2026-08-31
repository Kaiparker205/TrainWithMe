// This file configures Prisma CLI (migrations, etc.)
// The driver adapter is configured separately in src/lib/prisma.ts for the runtime client.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --env-file=.env node_modules/jiti/lib/jiti-cli.mjs ./prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"]!,
  },
});
