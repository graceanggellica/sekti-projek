const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const subms = await prisma.codingTaskSubmission.findMany({
    include: { user: true }
  });
  console.log(`Total Submissions: ${subms.length}`);
  subms.slice(0, 10).forEach(s => {
    console.log(`- User: ${s.user.name}, Grade: ${s.grade}, Status: ${s.status}`);
  });
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
