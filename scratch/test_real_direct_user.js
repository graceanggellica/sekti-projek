const { PrismaClient } = require('@prisma/client');

// Use direct host db.pxwzahamruumvfwidjxz.supabase.co on port 5432 with username 'postgres'
process.env.DATABASE_URL = "postgresql://postgres:brinLMS2025!@db.pxwzahamruumvfwidjxz.supabase.co:5432/postgres";

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
});

async function main() {
  console.log("=== Testing Real Direct Connection (username: postgres) ===");
  console.log("DATABASE_URL:", process.env.DATABASE_URL);
  try {
    const usersCount = await prisma.users.count();
    console.log("Connection successful! Total users:", usersCount);
  } catch (err) {
    console.error("Connection failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
