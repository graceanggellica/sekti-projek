const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const q = await prisma.codingTaskQuestion.findFirst({
    where: { title: { contains: 'Program Output Teks di Java' } }
  });
  
  const subms = await prisma.codingTaskSubmission.findMany({
    where: { question_id: q.id }
  });
  
  const zeroGrades = subms.filter(s => s.grade === 0).length;
  const total = subms.length;
  
  console.log(`Task: ${q.title}`);
  console.log(`Total Submissions: ${total}`);
  console.log(`Zero Grades: ${zeroGrades} (${((zeroGrades/total)*100).toFixed(1)}%)`);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
