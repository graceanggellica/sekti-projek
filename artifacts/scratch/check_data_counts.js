const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const materialCount = await prisma.material.count();
  const weekCount = await prisma.week.count();
  const userCount = await prisma.users.count();
  const gamifCount = await prisma.userGamification.count();

  console.log('Material Count:', materialCount);
  console.log('Week Count:', weekCount);
  console.log('User Count:', userCount);
  console.log('UserGamification Count:', gamifCount);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());


