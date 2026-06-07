const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Find all schedules for Quiz ID "2"
  const schedules = await prisma.quizSchedule.findMany({
    where: { quizId: "2" }
  });

  console.log("Current schedules for Quiz 2:", schedules);

  if (schedules.length === 2 && schedules[0].className === "DS" && schedules[1].className === "DS") {
    // Both are DS, we want to change one to IT
    const scheduleToUpdate = schedules[0].id;
    
    const updated = await prisma.quizSchedule.update({
      where: { id: scheduleToUpdate },
      data: { className: "IT" }
    });

    console.log("Successfully updated schedule:", updated);
  } else {
    console.log("Schedule condition not met. No updates performed.");
    console.log("Maybe it was already fixed or the state is different than expected.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
