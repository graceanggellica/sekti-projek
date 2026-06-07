const { PrismaClient } = require("@prisma/client");

const poolerUrl = "postgresql://postgres.pxwzahamruumvfwidjxz:brinLMS2025%21@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true";
console.log("Testing Connection Pooler URL:", poolerUrl);

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: poolerUrl
    }
  }
});

async function main() {
  console.log("Connecting via Pooler on port 6543...");
  try {
    const res = await prisma.$queryRaw`SELECT 1 as test`;
    console.log("Connection successful! Query result:", res);
  } catch (err) {
    console.error("Error during Pooler test:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
