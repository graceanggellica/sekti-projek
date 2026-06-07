const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    const schedules = await prisma.quizSchedule.findMany();
    console.log(`Found ${schedules.length} schedules.`);

    for (const s of schedules) {
        const trimmedId = s.id.trim();
        if (trimmedId !== s.id) {
            console.log(`Fixing ID: [${s.id}] -> [${trimmedId}]`);
            try {
                // Since we can't easily update the PK in Prisma, we move the data.
                await prisma.quizSchedule.delete({ where: { id: s.id } });
                await prisma.quizSchedule.create({
                    data: {
                        ...s,
                        id: trimmedId
                    }
                });
            } catch (err) {
                console.error(`Failed to fix [${s.id}]:`, err.message);
            }
        }
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
