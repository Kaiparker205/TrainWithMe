import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = global as unknown as { 
  prisma: PrismaClient; 
};

function createPrismaClient() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL environment variable is missing");
    throw new Error("DATABASE_URL environment variable is missing");
  }
  
  try {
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
    return new PrismaClient({ adapter, log: ["error", "warn"] });
  } catch (error) {
    console.error("Failed to create Prisma client:", error);
    throw new Error(`Failed to create Prisma client: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
// Last updated: 2026-04-18 for ExchangeRate model

