
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const userId = '3e83b426-ed87-43ca-9fc6-0bbcf9da2308'; // Example user ID from logs potentially, but I'll try to find any.
    // Actually, I'll just check all feedbacks.
    const feedbacks = await prisma.weekFeedback.findMany({
        select: { id: true, user_id: true, week_id: true, created_at: true }
    });
    console.log('ALL_FEEDBACKS:', JSON.stringify(feedbacks, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
