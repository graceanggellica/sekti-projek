const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({ where: { name: { contains: 'Maria Ingewati' } } });
  if (!user) return console.log("User not found");

  const subms = await prisma.codingTaskSubmission.findMany({
    where: { user_id: user.id },
    include: { question: true }
  });

  for (const s of subms) {
    console.log(`--- Question: ${s.question.title} (Week ${s.question.task_definition_id}) ---`);
    const project = await prisma.workspaceProject.findUnique({
      where: { id: s.project_id },
      include: { workspaces: true }
    });
    
    if (project && project.workspaces.length > 0) {
      project.workspaces.forEach(w => {
        console.log(`File: ${w.title}`);
        console.log(`Content:\n${w.code_content}`);
      });
    }
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
