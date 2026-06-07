const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const materials = await prisma.material.count();
  const videos = await prisma.video.count();
  console.log('Materials:', materials);
  console.log('Videos:', videos);
}

main();
