const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: "Maria Ingewati" } }
  });
  
  if (!user) {
    console.log("User not found");
    return;
  }
  
  const records = await prisma.gamificationCodingRecord.findMany({
    where: { user_id: user.id },
    orderBy: { week_id: 'asc' }
  });
  
  console.log(`User: ${user.name}`);
  for (const r of records) {
    console.log(`Week ${r.week_id}: Score ${r.total_score}, XP ${r.total_xp_earned}`);
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
