
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    include: {
      UserGamification: true
    }
  });

  const students = users.filter(u => u.role === 'MAHASISWA' && u.UserGamification);
  const lecturers = users.filter(u => u.role === 'DOSEN' && u.UserGamification);

  console.log('Students with XP:');
  students.forEach(u => {
    console.log(`- ${u.name} (${u.email}): ${u.UserGamification.xp} XP, Level ${u.UserGamification.level}`);
  });

  console.log('\nLecturers with XP:');
  lecturers.forEach(u => {
    console.log(`- ${u.name} (${u.email}): ${u.UserGamification.xp} XP, Level ${u.UserGamification.level}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


