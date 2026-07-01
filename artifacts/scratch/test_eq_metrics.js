
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Fetching first user...");
    const user = await prisma.users.findFirst();
    if (!user) {
      console.log("No users found.");
      return;
    }
    console.log(`Testing EqMetrics for user: ${user.id} (${user.name})`);
    
    const eqMetrics = await prisma.eqMetrics.findUnique({
      where: { user_id: user.id },
    });
    
    console.log("Result:", eqMetrics);
  } catch (error) {
    console.error("Error during test:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();


