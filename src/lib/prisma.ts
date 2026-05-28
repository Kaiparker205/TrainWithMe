import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = global as unknown as { 
  prisma: PrismaClient; 
};

function createPrismaClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is missing");
  }
  
  const dbUrl = new URL(process.env.DATABASE_URL);
  
  const adapter = new PrismaMariaDb({
    host: dbUrl.hostname,
    port: parseInt(dbUrl.port, 10) || 3306,
    user: dbUrl.username,
    password: dbUrl.password,
    database: dbUrl.pathname.slice(1), // remove leading slash
    connectionLimit: 10,
  });

  console.log("Initializing Prisma Client with adapter...");
  return new PrismaClient({ adapter, log: ["query", "error", "warn"] });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
// Last updated: 2026-04-18 for ExchangeRate model

