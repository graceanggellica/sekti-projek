import { prisma } from "../lib/prisma";
import { recalculateUserXP } from "../lib/gamification-engine";

async function syncAllUsers() {
  console.log("Starting full gamification sync...");
  
  const users = await prisma.users.findMany({
    where: { role: "MAHASISWA" }
  });
  
  console.log(`Found ${users.length} students to sync.`);
  
  for (const user of users) {
    try {
      console.log(`Syncing user: ${user.name} (${user.id})...`);
      await recalculateUserXP(user.id);
    } catch (err) {
      console.error(`Failed to sync user ${user.id}:`, err);
    }
  }
  
  console.log("Full sync complete!");
}

syncAllUsers()
  .catch(err => console.error(err))
  .finally(() => prisma.$disconnect());

