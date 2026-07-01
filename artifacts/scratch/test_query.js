
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const filter = 'overall';
  const sortColumn = 'xp';
  
  const leaderboard = await prisma.$queryRawUnsafe(`
    SELECT 
      u.id as "userId",
      u.name as "name",
      u.email as "email",
      u.role as "role",
      u.kelas as "className",
      u.performance as "db_performance",
      m."avatarDataUrl" as "avatar",
      COALESCE(g.xp, 0) as "xp",
      COALESCE(g.level, 1) as "level",
      COALESCE(g.kognitif_score, 0) as "kognitif_score",
      COALESCE(g.keaktifan_score, 0) as "keaktifan_score"
    FROM users u
    LEFT JOIN mahasiswa m ON u.id = m.user_id
    LEFT JOIN "user_gamification" g ON u.id = g.user_id
    WHERE u.role = 'MAHASISWA'
    ORDER BY "${sortColumn}" DESC, TRIM(u.name) ASC
    LIMIT 10
  `);

  console.log('Leaderboard result count:', leaderboard.length);
  leaderboard.forEach(l => {
    console.log(`- ${l.name}: ${l.xp} XP, Role: ${l.role}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


