const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({ where: { name: { contains: 'Grace Angellica' } } });
  const userId = user.id;

  const [codingRecords, weeks] = await Promise.all([
    prisma.gamificationCodingRecord.findMany({ where: { user_id: userId } }),
    prisma.week.findMany({
      orderBy: { order: 'asc' },
      take: 7,
      include: { codingTaskDefinition: { include: { questions: true } } }
    })
  ]);

  const nilaiData = weeks.map(w => {
    const coding = codingRecords.find(r => r.week_id === w.id);
    let codingScore = 0;
    if (coding) {
      codingScore = coding.total_score;
    }
    return { name: `W${w.order || w.id}`, tugas: codingScore };
  });

  console.log(JSON.stringify(nilaiData, null, 2));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
