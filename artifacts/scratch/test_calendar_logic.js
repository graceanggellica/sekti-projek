
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    // Picking a user that definitely exists from earlier results
    const authUserId = 'af70e763-1274-4a1e-9562-114b1c7fc4ca'; 
    
    const user = await prisma.users.findUnique({
      where: { id: authUserId },
      select: { kelas: true }
    });
    
    console.log('User found:', user);

    const [schedules, submissions, materialProgress] = await Promise.all([
      prisma.quizSchedule.findMany({
        include: { quiz: { select: { title: true } } }
      }),
      prisma.codingTaskSubmission.findMany({
        where: { user_id: authUserId },
        include: { question: { include: { taskDefinition: { select: { title: true } } } } }
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: authUserId, completed_at: { not: null } },
        include: { material: { select: { title: true } } }
      })
    ]);

    console.log('Schedules count:', schedules.length);
    console.log('Submissions count:', submissions.length);
    console.log('Material progress count:', materialProgress.length);

    const events = {};
    
    schedules.forEach(s => {
      if (s.deadline) {
        const d = new Date(s.deadline);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];
        events[dateKey].push({ type: 'quiz', label: 'Deadline: ' + (s.quiz?.title || 'Unknown'), isDeadline: true });
      }
    });

    submissions.forEach(s => {
      if (s.submitted_at) {
        const d = new Date(s.submitted_at);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];
        events[dateKey].push({ type: 'code', label: 'Selesai: ' + (s.question?.taskDefinition?.title || 'Unknown'), isDone: true });
      }
    });

    materialProgress.forEach(m => {
      if (m.completed_at) {
        const d = new Date(m.completed_at);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];
        events[dateKey].push({ type: 'read', label: 'Selesai: ' + (m.material?.title || 'Unknown'), isDone: true });
      }
    });

    console.log('Generated events keys:', Object.keys(events));
    console.log('Sample events for key ' + Object.keys(events)[0] + ':', events[Object.keys(events)[0]]);

  } catch (e) {
    console.error('Test failed:', e);
  } finally {
    await prisma.$disconnect();
  }
}

test();


