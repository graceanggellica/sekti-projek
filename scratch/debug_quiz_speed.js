 const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const latestAttempt = await prisma.userQuizAttempt.findFirst({
    where: { status: 'SUBMITTED' },
    orderBy: { finished_at: 'desc' },
    include: { quiz: true }
  });

  if (!latestAttempt) {
    console.log('No submitted attempts found');
    return;
  }

  console.log('Latest Attempt:', JSON.stringify(latestAttempt, null, 2));
  
  const timeSpentSecs = (new Date(latestAttempt.finished_at).getTime() - new Date(latestAttempt.started_at).getTime()) / 1000;
  const timeLimitSecs = (latestAttempt.quiz.time_limit || 0) * 60;
  const timeLeftRatio = timeLimitSecs > 0 ? (timeLimitSecs - timeSpentSecs) / timeLimitSecs : 0;
  
  console.log('Time Spent (s):', timeSpentSecs);
  console.log('Time Limit (s):', timeLimitSecs);
  console.log('Time Left Ratio:', timeLeftRatio);
}

check();
