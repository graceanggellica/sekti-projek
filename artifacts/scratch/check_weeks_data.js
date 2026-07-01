const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const weeks = await prisma.week.findMany({
    include: {
      material: true,
      quiz: true,
      codingTaskDefinition: true
    }
  });

  console.log('Weeks Data:');
  weeks.forEach(w => {
    console.log(`- Week ${w.id}: title="${w.title}", material="${w.material_slug}", quiz="${w.quiz_id}", hasCoding=${!!w.codingTaskDefinition}`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());


