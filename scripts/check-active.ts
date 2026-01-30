
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const now = new Date();
  
  const total = await prisma.personnel.count();
  const active = await prisma.personnel.count({
    where: {
      OR: [
        { endDate: null },
        { endDate: { gt: now } }
      ]
    }
  });
  const resigned = await prisma.personnel.count({
    where: {
      endDate: { lte: now }
    }
  });

  console.log(`Total: ${total}`);
  console.log(`Active (endDate null or > now): ${active}`);
  console.log(`Resigned (endDate <= now): ${resigned}`);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
