import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

// Using connectionString from env if available, or the user's local postgres db url
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/postgres?schema=public';

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export default prisma;
