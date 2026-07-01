// artifacts/scratch/check_leaderboard_data.js
// Run: node --env-file=.env artifacts/scratch/check_leaderboard_data.js

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('=== CEK SEMUA MAHASISWA DI SUPABASE ===\n');

  // 1. Semua mahasiswa
  const allStudents = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    select: { id: true, name: true, email: true, kelas: true },
    orderBy: { name: 'asc' }
  });
  console.log(`Total mahasiswa: ${allStudents.length}`);

  // 2. Gamification records yang ada
  const gamifRecords = await prisma.userGamification.findMany({
    select: { user_id: true, xp: true, level: true, kognitif_score: true, keaktifan_score: true }
  });
  const gamifMap = Object.fromEntries(gamifRecords.map(g => [g.user_id, g]));

  // 3. Quiz attempts per user
  const quizAttempts = await prisma.userQuizAttempt.findMany({
    where: { status: 'SUBMITTED' },
    select: { user_id: true, quiz_id: true, score: true }
  });
  const quizByUser = {};
  quizAttempts.forEach(a => {
    if (!quizByUser[a.user_id]) quizByUser[a.user_id] = [];
    quizByUser[a.user_id].push(a);
  });

  // 4. Coding submissions per user
  const codingSubmissions = await prisma.codingTaskSubmission.findMany({
    where: { status: { in: ['SUBMITTED', 'GRADED'] } },
    select: { user_id: true, grade: true }
  });
  const codingByUser = {};
  codingSubmissions.forEach(s => {
    if (!codingByUser[s.user_id]) codingByUser[s.user_id] = [];
    codingByUser[s.user_id].push(s);
  });

  // 5. Material progress per user
  const matProgress = await prisma.userMaterialProgress.findMany({
    where: { completed_at: { not: null } },
    select: { user_id: true }
  });
  const matByUser = {};
  matProgress.forEach(m => {
    matByUser[m.user_id] = (matByUser[m.user_id] || 0) + 1;
  });

  console.log('\n--- DETAIL TIAP MAHASISWA ---');
  console.log('No | Nama | Kelas | Has Gamif? | XP | Level | Quiz Attempts | Coding Subs | Mat Done');
  console.log('-'.repeat(120));

  allStudents.forEach((student, i) => {
    const gamif   = gamifMap[student.id];
    const quizzes = quizByUser[student.id] || [];
    const codings = codingByUser[student.id] || [];
    const mats    = matByUser[student.id] || 0;

    const hasGamif = !!gamif;
    const xp       = gamif?.xp ?? 0;
    const level    = gamif?.level ?? 1;

    console.log(
      `${String(i+1).padStart(3)} | ${(student.name || '—').padEnd(30)} | ${(student.kelas || '—').padEnd(5)} | ` +
      `${hasGamif ? '  YES   ' : '   NO   '} | ${String(xp).padStart(5)} | ${String(level).padStart(5)} | ` +
      `${String(quizzes.length).padStart(13)} | ${String(codings.length).padStart(11)} | ${String(mats).padStart(8)}`
    );
  });

  // Ringkasan
  const withGamif    = allStudents.filter(s => !!gamifMap[s.id] && (gamifMap[s.id].xp > 0 || gamifMap[s.id].level > 1));
  const withQuiz     = allStudents.filter(s => (quizByUser[s.id] || []).length > 0);
  const withCoding   = allStudents.filter(s => (codingByUser[s.id] || []).length > 0);
  const withMat      = allStudents.filter(s => (matByUser[s.id] || 0) > 0);
  const withNothing  = allStudents.filter(s =>
    !gamifMap[s.id] &&
    (quizByUser[s.id] || []).length === 0 &&
    (codingByUser[s.id] || []).length === 0 &&
    (matByUser[s.id] || 0) === 0
  );

  console.log('\n=== RINGKASAN ===');
  console.log(`Total mahasiswa     : ${allStudents.length}`);
  console.log(`Punya data gamifikasi: ${withGamif.length}`);
  console.log(`Punya quiz attempt  : ${withQuiz.length}`);
  console.log(`Punya coding submit : ${withCoding.length}`);
  console.log(`Punya materi selesai: ${withMat.length}`);
  console.log(`\nBELUM ADA DATA APAPUN (akan muncul kosong di leaderboard):`);
  withNothing.forEach((s, i) => {
    console.log(`  ${i+1}. ${s.name} (${s.email}) - kelas: ${s.kelas || 'N/A'}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


