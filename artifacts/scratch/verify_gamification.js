const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    take: 10,
    include: {
      UserGamification: true,
      quizAttempts: true,
      codingTaskSubmissions: true,
      materialProgress: true
    }
  });

  users.forEach(u => {
    console.log(`User: ${u.name || u.email}`);
    console.log(`- Gamification:`, u.UserGamification);
    console.log(`- Quiz Attempts: ${u.quizAttempts ? u.quizAttempts.length : 0}`);
    console.log(`- Coding Submissions: ${u.codingTaskSubmissions ? u.codingTaskSubmissions.length : 0}`);
    
    if (u.UserGamification) {
      const g = u.UserGamification;
      const kognitif = (Number(g.coding_score_sum || 0) + Number(g.quiz_score_sum || 0) + Number(g.retry_sum || 0)) / 3;
      const keaktifan = ((Number(g.consistency_sum || 0) + Number(g.speed_coding_sum || 0)) / 2 + (Number(g.speed_quiz_sum || 0) + Number(g.participation_sum || 0)) / 2) / 2;
      const xp = (kognitif * 0.8) + (keaktifan * 0.2);
      
      console.log(`  -> Computed Kognitif: ${Math.round(kognitif)}`);
      console.log(`  -> Computed Keaktifan: ${Math.round(keaktifan)}`);
      console.log(`  -> Computed XP: ${Math.round(xp)}`);
      console.log(`  -> Stored Level: ${g.level}`);
    } else {
       console.log(`  -> NO GAMIFICATION RECORD (Will use fallback in dashboard)`);
    }
    console.log('---');
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


