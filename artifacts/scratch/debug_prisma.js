const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { role: 'MAHASISWA' },
    include: {
      mahasiswa: true,
      UserGamification: true
    }
  });
  console.log('User keys:', Object.keys(user || {}));
}

main()
  .catch(e => {
    console.error('ERROR MESSAGE:', e.message);
  })
  .finally(async () => await prisma.$disconnect());


