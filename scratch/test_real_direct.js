const { PrismaClient } = require('@prisma/client');

// Use direct host db.pxwzahamruumvfwidjxz.supabase.co on port 5432
process.env.DATABASE_URL = "postgresql://postgres.pxwzahamruumvfwidjxz:brinLMS2025!@db.pxwzahamruumvfwidjxz.supabase.co:5432/postgres";

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
});

async function main() {
  console.log("=== Testing Real Direct Connection ===");
  console.log("DATABASE_URL:", process.env.DATABASE_URL);
  try {
    const usersCount = await prisma.users.count();
    console.log("Connection successful! Total users:", usersCount);
  } catch (err) {
    console.error("Connection failed with real direct URL:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
