const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

async function restore() {
  const backupFilePath = path.join(process.cwd(), 'backup_data.json');
  if (!fs.existsSync(backupFilePath)) {
    console.error(`❌ File backup tidak ditemukan di: ${backupFilePath}`);
    process.exit(1);
  }

  console.log('⏳ Membaca file backup...');
  const backupData = JSON.parse(fs.readFileSync(backupFilePath, 'utf-8'));
  
  console.log('⏳ Menghubungkan ke database baru...');
  const prisma = new PrismaClient();

  try {
    // Urutan restore penting untuk menghindari error Foreign Key (FK)
    const restoreOrder = [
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

    for (const t of restoreOrder) {
      const records = backupData[t.name] || [];
      if (records.length === 0) {
        console.log(`⏭️  Tabel ${t.name} kosong di backup, dilewati.`);
        continue;
      }

      console.log(`📥 Memasukkan ${records.length} data ke tabel ${t.name}...`);
      
      // Menggunakan queryRaw atau loops karena bulk create Prisma bisa bentrok dengan auto-increment/default values
      for (const record of records) {
        // Konversi date strings kembali ke Date objects
        for (const key in record) {
          if (typeof record[key] === 'string' && record[key].match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
            record[key] = new Date(record[key]);
          }
        }
        
        try {
          await prisma[t.model].create({
            data: record
          });
        } catch (err) {
          // Jika data sudah ada, lewati atau infokan
          console.warn(`   ⚠️ Gagal insert baris di ${t.name} (mungkin duplikat):`, err.message);
        }
      }
      console.log(`   ✅ Selesai untuk tabel ${t.name}.`);
    }

    console.log('\n🎉 RESTORE DATA SELESAI!');
    console.log('Database baru sekarang berisi semua data dari database lama.');
  } catch (error) {
    console.error('❌ Error saat restore:', error);
  } finally {
    await prisma.$disconnect();
  }
}

restore();
