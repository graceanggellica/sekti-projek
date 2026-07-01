const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const DAYS_WINDOW = 14;
const windowStart = new Date(Date.now() - DAYS_WINDOW * 24 * 60 * 60 * 1000);

function formatStatement(stmt) {
  return {
    id: stmt.id,
    verb: stmt.verb_id,
    object: stmt.object_id,
    timestamp: stmt.timestamp,
    hasResult: Boolean(stmt.result),
    hasCompletion: Boolean(stmt.result && stmt.result.completion !== undefined),
    hasSuccess: Boolean(stmt.result && stmt.result.success !== undefined),
    hasScore: Boolean(
      stmt.result &&
      stmt.result.score &&
      (stmt.result.score.raw !== undefined || stmt.result.score.scaled !== undefined)
    ),
    hasDuration: Boolean(stmt.result && stmt.result.duration),
    contextHints: stmt.context
      ? {
          hasInstructor: Boolean(stmt.context.instructor),
          hasTeam: Boolean(stmt.context.team),
          hasContextActivities: Boolean(stmt.context.contextActivities),
        }
      : null,
  };
}

async function main() {
  console.log("[xAPI Audit] mulai...");

  const total = await prisma.xapiStatement.count();
  console.log(`Total statements: ${total}`);

  if (total === 0) {
    console.log("Tidak ada data xAPI tersimpan.");
    return;
  }

  const lastStatements = await prisma.xapiStatement.findMany({
    take: 5,
    orderBy: { timestamp: "desc" },
    select: {
      id: true,
      verb_id: true,
      object_id: true,
      timestamp: true,
      result: true,
      context: true,
    },
  });

  console.log("\n5 Statement terbaru (ringkas):");
  lastStatements.forEach((stmt, idx) => {
    console.log(`${idx + 1}.`, formatStatement(stmt));
  });

  const verbGroup = await prisma.xapiStatement.groupBy({
    by: ["verb_id"],
    where: { timestamp: { gte: windowStart } },
    _count: { _all: true },
    orderBy: { _count: { verb_id: "desc" } },
    take: 10,
  });

  console.log(`\nTop 10 verb (dalam ${DAYS_WINDOW} hari terakhir):`);
  verbGroup.forEach((item, idx) => {
    console.log(`${idx + 1}. ${item.verb_id} -> ${item._count._all}`);
  });

  const objectGroup = await prisma.xapiStatement.groupBy({
    by: ["object_id"],
    where: { timestamp: { gte: windowStart } },
    _count: { _all: true },
    orderBy: { _count: { object_id: "desc" } },
    take: 10,
  });

  console.log(`\nTop 10 object (dalam ${DAYS_WINDOW} hari terakhir):`);
  objectGroup.forEach((item, idx) => {
    console.log(`${idx + 1}. ${item.object_id} -> ${item._count._all}`);
  });

  const resultSample = await prisma.xapiStatement.findMany({
    where: {
      timestamp: { gte: windowStart },
      result: { not: null },
    },
    orderBy: { timestamp: "desc" },
    take: 200,
    select: { result: true },
  });

  if (resultSample.length > 0) {
    const counters = resultSample.reduce(
      (acc, item) => {
        const result = item.result || {};
        if (result.completion !== undefined) acc.completion += 1;
        if (result.success !== undefined) acc.success += 1;
        if (result.score && (result.score.raw !== undefined || result.score.scaled !== undefined)) {
          acc.score += 1;
        }
        if (result.duration) acc.duration += 1;
        return acc;
      },
      { completion: 0, success: 0, score: 0, duration: 0 }
    );

    console.log(`\nSample result fields (dari ${resultSample.length} statement terbaru dengan result dalam ${DAYS_WINDOW} hari):`);
    console.log(counters);
  } else {
    console.log("\nTidak ditemukan statement dengan result dalam sample window.");
  }

  const contextSample = await prisma.xapiStatement.findMany({
    where: {
      timestamp: { gte: windowStart },
      context: { not: null },
    },
    orderBy: { timestamp: "desc" },
    take: 50,
    select: { context: true },
  });

  const contextSummary = contextSample.reduce(
    (acc, item) => {
      const ctx = item.context || {};
      if (ctx.contextActivities) acc.contextActivities += 1;
      if (ctx.instructor) acc.instructor += 1;
      if (ctx.team) acc.team += 1;
      if (ctx.extensions) acc.extensions += 1;
      return acc;
    },
    { contextActivities: 0, instructor: 0, team: 0, extensions: 0 }
  );

  console.log(`\nSample context fields (${contextSample.length} statement terbaru dengan context dalam ${DAYS_WINDOW} hari):`);
  console.log(contextSummary);

  const firstInWindow = await prisma.xapiStatement.findFirst({
    where: { timestamp: { gte: windowStart } },
    orderBy: { timestamp: "asc" },
    select: { timestamp: true },
  });
  const latest = lastStatements[0];

  if (firstInWindow && latest) {
    console.log(`\nRentang waktu sample: ${firstInWindow.timestamp?.toISOString()} -> ${latest.timestamp?.toISOString()}`);
  }
}

main()
  .catch((err) => {
    console.error("[xAPI Audit] Error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

