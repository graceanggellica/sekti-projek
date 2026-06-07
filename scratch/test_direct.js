const { PrismaClient } = require('@prisma/client');

// Use direct URL for DATABASE_URL
process.env.DATABASE_URL = "postgresql://postgres.pxwzahamruumvfwidjxz:brinLMS2025!@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres";

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
});

async function main() {
  console.log("=== Testing Direct Connection ===");
  console.log("DATABASE_URL:", process.env.DATABASE_URL);
  try {
    const usersCount = await prisma.users.count();
    console.log("Connection successful! Total users:", usersCount);
  } catch (err) {
    console.error("Connection failed with direct URL:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
