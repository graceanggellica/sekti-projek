const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  const submissions = await p.codingTaskSubmission.findMany({
    select: { grade: true }
  });
  const grades = [...new Set(submissions.map(s => s.grade))];
  console.log("All unique grades in database:", grades);
}

run().catch(console.error).finally(() => p.$disconnect());
