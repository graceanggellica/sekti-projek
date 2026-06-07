const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: 'Grace Angellica' } }
  });
  
  const q = await prisma.codingTaskQuestion.findFirst({
    where: { title: { contains: 'Program Output Teks di Java' } }
  });

  const workspace = await prisma.workspace.findFirst({
    where: { 
      owner_id: user.id,
      question_id: q.id
    },
    include: { codes: { orderBy: { updated_at: 'desc' }, take: 1 } }
  });
  
  if (workspace && workspace.codes.length > 0) {
    console.log(`Code for ${user.name}:`);
    console.log(workspace.codes[0].content);
  } else {
    console.log("No code found in workspace");
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
