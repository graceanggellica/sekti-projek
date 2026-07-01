const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: {
      quizAttempts: { select: { id: true } },
      codingTaskSubmissions: { select: { id: true } },
      materialProgress: { where: { completed_at: { not: null } }, select: { material_slug: true } }
    }
  });

  console.log(`Total Students: ${users.length}`);
  
  const noActivity = users.filter(u => 
    u.quizAttempts.length === 0 && 
    u.codingTaskSubmissions.length === 0 && 
    u.materialProgress.length === 0
  );

  console.log(`Students with NO activity: ${noActivity.length}`);
  noActivity.slice(0, 10).forEach(u => {
    console.log(`- ${u.name || u.email} (${u.id})`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


