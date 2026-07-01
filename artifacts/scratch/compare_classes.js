
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const data = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: { mahasiswa: true }
  });
  
  console.log('Class comparison:');
  data.slice(0, 10).forEach(u => {
    console.log(`- ${u.name}: User.kelas=${u.kelas}, Mahasiswa.className=${u.mahasiswa?.className}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


