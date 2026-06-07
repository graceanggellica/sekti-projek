const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  // Let's get the users to find the correct student
  const students = await p.users.findMany({
    where: { role: 'MAHASISWA' },
    select: { id: true, name: true, email: true, kelas: true }
  });
  console.log("Students:", students);

  for (const student of students) {
    console.log(`\n=== Student: ${student.name} (${student.id}) ===`);
    
    // Quiz Attempts
    const attempts = await p.userQuizAttempt.findMany({
      where: { user_id: student.id },
      include: { quiz: true }
    });
    console.log("Quiz Attempts:");
    attempts.forEach(a => {
      console.log(`- Quiz: ${a.quiz.title} (${a.quiz.id})`);
      console.log(`  Status: ${a.status}, Score: ${a.score}, Correct: ${a.correct}/${a.total}`);
    });

    // Gamification Quiz Records
    const gamifRecords = await p.gamificationQuizRecord.findMany({
      where: { user_id: student.id }
    });
    console.log("Gamification Quiz Records:", gamifRecords);
  }
}

run().catch(console.error).finally(() => p.$disconnect());
