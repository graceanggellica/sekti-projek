const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Mengambil argument path file SQL dari command line
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('❌ Mohon berikan path lengkap file SQL yang ingin di-import.');
  console.log('Contoh penggunaan: node scripts/import_sql.js "C:\\Users\\ACER\\Downloads\\workspace_rows.sql"');
  process.exit(1);
}

const sqlFilePath = args[0];

if (!fs.existsSync(sqlFilePath)) {
  console.error(`❌ File tidak ditemukan di: ${sqlFilePath}`);
  process.exit(1);
}

async function importSql() {
  console.log(`⏳ Membaca file: ${path.basename(sqlFilePath)}...`);
  const sqlContent = fs.readFileSync(sqlFilePath, 'utf-8');

  console.log('⏳ Menghubungkan ke database baru...');
  const prisma = new PrismaClient();

  try {
    console.log('📥 Menjalankan query SQL langsung ke database (proses ini mungkin memakan waktu)...');
    
    // Mengeksekusi seluruh query SQL di dalam file
    await prisma.$executeRawUnsafe(sqlContent);
    
    console.log(`\n🎉 BERHASIL! Semua data dari ${path.basename(sqlFilePath)} telah sukses dimasukkan ke database baru.`);
  } catch (error) {
    console.error('❌ Error saat import SQL:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

importSql();
