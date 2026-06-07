const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("=== Available Prisma Properties ===");
  const keys = Object.keys(prisma);
  console.log("Prisma keys:", keys.filter(k => !k.startsWith('_')));

  try {
    console.log("\n=== Testing Connection ===");
    const usersCount = await prisma.users.count();
    console.log("Total users in database:", usersCount);

    console.log("\n=== Testing user_gamification vs userGamification ===");
    if (prisma.user_gamification) {
      console.log("prisma.user_gamification exists");
      const count = await prisma.user_gamification.count();
      console.log("user_gamification count:", count);
    } else {
      console.log("prisma.user_gamification DOES NOT exist");
    }

    if (prisma.userGamification) {
      console.log("prisma.userGamification exists");
      const count = await prisma.userGamification.count();
      console.log("userGamification count:", count);
    } else {
      console.log("prisma.userGamification DOES NOT exist");
    }

  } catch (err) {
    console.error("Error running DB queries:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
