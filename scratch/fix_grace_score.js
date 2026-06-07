const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: 'Grace Angellica' } }
  });
  
  if (!user) return console.log("User not found");

  // Force grade to 10 for any 0 grade in Introduction to OOP
  const q = await prisma.codingTaskQuestion.findFirst({
    where: { title: { contains: 'Program Output Teks di Java' } }
  });

  const update = await prisma.codingTaskSubmission.updateMany({
    where: { 
      user_id: user.id,
      question_id: q.id,
      grade: 0
    },
    data: { grade: 10 }
  });
  
  console.log(`Updated ${update.count} submissions for Grace`);
  
  // Now trigger sync_gamification.js logic for her
  // (I'll just run my repair script again after this)
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
