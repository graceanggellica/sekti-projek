const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const quizSchedules = await prisma.quizSchedule.findMany();
    console.log(JSON.stringify(quizSchedules, null, 2));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());

