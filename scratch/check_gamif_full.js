const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: "Maria Ingewati" } },
    include: { UserGamification: true }
  });
  
  if (user && user.UserGamification) {
    console.log(JSON.stringify(user.UserGamification, null, 2));
  } else {
    console.log("No gamification found");
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
