import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = global as unknown as { prisma_v3: PrismaClient };

const createPrismaClient = () => {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error("DATABASE_URL is missing");
  }
  
  // Clean URL for standard pg driver
  // channel_binding is specifically for the serverless direct driver and can break standard pg
  const url = rawUrl.split('&channel_binding=require').join('');
  
  console.log("DB_INIT: Initializing Prisma with Clean URL:", url.substring(0, 30) + "...");
  
  const pool = new Pool({ 
    connectionString: url,
    ssl: {
      rejectUnauthorized: false
    }
  });
  
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ 
    adapter,
    log: ['error', 'warn'] 
  });
};

export const prisma = globalForPrisma.prisma_v3 || createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma_v3 = prisma;
}

export default prisma;
