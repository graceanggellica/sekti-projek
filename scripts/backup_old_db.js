const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

async function backup() {
  console.log('⏳ Menghubungkan ke database lama...');
  const prisma = new PrismaClient();
  const backupData = {};

  try {
    // List tabel yang mau di-backup
    const tables = [
      { name: 'institutions', model: 'institutions' },
      { name: 'groups', model: 'groups' },
      { name: 'users', model: 'users' },
      { name: 'mahasiswa', model: 'mahasiswa' },
      { name: 'dosen', model: 'dosen' },
      { name: 'InvitationCode', model: 'invitationCode' },
      { name: 'Quiz', model: 'quiz' },
      { name: 'QuizQuestion', model: 'quizQuestion' },
      { name: 'QuizAnswer', model: 'quizAnswer' },
      { name: 'UserQuizAttempt', model: 'userQuizAttempt' },
      { name: 'gamification_coding_records', model: 'gamification_coding_records' },
      { name: 'gamification_quiz_records', model: 'gamification_quiz_records' },
      { name: 'user_gamification', model: 'user_gamification' }
    ];

    for (const t of tables) {
      console.log(`📦 Mengambil data dari tabel: ${t.name}...`);
      try {
        const data = await prisma[t.model].findMany();
        backupData[t.name] = data;
        console.log(`   ✅ Berhasil mengambil ${data.length} baris.`);
      } catch (err) {
        console.warn(`   ⚠️ Gagal/Tidak ada data untuk tabel ${t.name}:`, err.message);
      }
    }

    const backupFilePath = path.join(process.cwd(), 'backup_data.json');
    fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf-8');
    console.log(`\n🎉 BACKUP SELESAI!`);
    console.log(`📁 File backup disimpan di: ${backupFilePath}`);
    console.log('Silakan amankan file ini sebelum mengganti .env kamu.');
  } catch (error) {
    console.error('❌ Error saat backup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

backup();
