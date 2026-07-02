/**
 * import_all_tables.js
 * 
 * Script untuk mengimport semua file SQL dari folder Downloads ke database Supabase baru.
 * Fitur:
 *  - Import bulk terlebih dahulu (cepat).
 *  - Jika bulk gagal, fallback ke import per-baris (melewati baris yang error).
 *  - Urutan import sesuai dependency (tabel induk dahulu).
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const DOWNLOADS_DIR = 'C:\\Users\\ACER\\Downloads';

// Urutan import berdasarkan dependency (tabel induk/master terlebih dahulu)
const IMPORT_ORDER = [
  'institutions_rows.sql',
  'groups_rows.sql',
  'invitation_codes_rows.sql',
  'users_rows.sql',
  'dosen_rows.sql',
  'mahasiswa_rows.sql',
  'verbs_rows.sql',
  'activities_rows.sql',
  'materials_rows.sql',
  'material_slides_rows.sql',
  'material_schedules_rows.sql',
  'videos_rows.sql',
  'quizzes_rows.sql',
  'quiz_schedules_rows.sql',
  'questions_rows.sql',
  'answers_rows.sql',
  'weeks_rows.sql',
  'week_feedback_links_rows.sql',
  'coding_task_definitions_rows.sql',
  'coding_task_questions_rows.sql',
  'coding_task_schedules_rows.sql',
  'model_metadata_rows.sql',
  'workspace_projects_rows.sql',
  'workspace_rows.sql',
  'user_material_progress_rows.sql',
  'user_video_progress_rows.sql',
  'user_quiz_attempts_rows.sql',
  'week_feedbacks_rows.sql',
  'coding_task_submissions_rows.sql',
  'ai_chat_sessions_rows.sql',
  'ai_chat_messages_rows.sql',
  'ai_automated_feedbacks_rows.sql',
  'ai_assists_rows.sql',
  'user_gamification_rows.sql',
  'gamification_coding_records_rows.sql',
  'gamification_quiz_records_rows.sql',
  'user_metrics_rows.sql',
  'user_metrics_history_rows.sql',
  'eq_metrics_rows.sql',
  'eq_metrics_history_rows.sql',
  // File besar dengan potensi data invalid — di-import terakhir dengan fallback per-baris
  'xapi_statements_rows.sql',
  '_prisma_migrations_rows.sql',
];

/**
 * Memecah satu INSERT INTO ... VALUES (r1),(r2),... menjadi array INSERT per-baris.
 * Menangani: string yang di-quote, parenthesis bersarang, escape character.
 */
function splitInsertIntoRows(sql) {
  // Cari header INSERT INTO ... VALUES
  const headerMatch = sql.match(/^(INSERT INTO\s+.+?\s+VALUES\s*)(\()/si);
  if (!headerMatch) {
    return [sql]; // Tidak bisa diparse, kembalikan apa adanya
  }

  const header = headerMatch[1]; // e.g. INSERT INTO "public"."foo" (...) VALUES
  const startIndex = headerMatch.index + headerMatch[1].length;

  const rows = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let rowStart = startIndex;

  for (let i = startIndex; i < sql.length; i++) {
    const ch = sql[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }

    if (ch === "'" && !inString) {
      inString = true;
      continue;
    }
    if (ch === "'" && inString) {
      // Perhatikan escaped single quote: ''
      if (sql[i + 1] === "'") {
        i++; // Skip '' (escaped quote)
      } else {
        inString = false;
      }
      continue;
    }

    if (inString) continue;

    if (ch === '(') {
      depth++;
      if (depth === 1) rowStart = i;
    } else if (ch === ')') {
      depth--;
      if (depth === 0) {
        const rowValues = sql.slice(rowStart, i + 1);
        rows.push(`${header}${rowValues};`);
      }
    }
  }

  return rows.length > 0 ? rows : [sql];
}

/**
 * Import satu file SQL.
 * - Coba bulk import terlebih dahulu.
 * - Jika gagal, pecah menjadi per-baris dan import satu-satu.
 */
async function importFile(prisma, filePath) {
  const filename = path.basename(filePath);
  const sizeInMB = (fs.statSync(filePath).size / (1024 * 1024)).toFixed(2);
  console.log(`\n📂 [${filename}] (${sizeInMB} MB)`);

  let sqlContent = fs.readFileSync(filePath, 'utf-8').trim();
  if (!sqlContent) {
    console.log(`   ⏭️  Kosong, dilewati.`);
    return { success: 0, failed: 0, skipped: true };
  }

  // Wrap dengan replica role untuk menonaktifkan foreign key triggers sementara
  const wrap = (q) => `SET session_replication_role = 'replica';\n${q}\nSET session_replication_role = 'origin';`;

  // 1. Coba bulk import
  try {
    await prisma.$executeRawUnsafe(wrap(sqlContent));
    console.log(`   ✅ Bulk import BERHASIL.`);
    return { success: 1, failed: 0, method: 'bulk' };
  } catch (bulkErr) {
    const errMsg = bulkErr.message?.split('\n')[0] ?? bulkErr.message;
    console.warn(`   ⚠️  Bulk import gagal: ${errMsg}`);
    console.log(`   🔄 Fallback ke import PER-BARIS...`);
  }

  // 2. Fallback: per-baris
  const rows = splitInsertIntoRows(sqlContent);

  if (rows.length <= 1) {
    console.error(`   ❌ Tidak bisa dipecah per-baris. File ini dilewati.`);
    return { success: 0, failed: 1, method: 'none' };
  }

  console.log(`   📝 Total baris: ${rows.length}. Mulai import...`);
  let success = 0;
  let failed = 0;
  const failedSamples = [];

  for (let i = 0; i < rows.length; i++) {
    if (i > 0 && i % 500 === 0) {
      console.log(`   ... ${i}/${rows.length} (✅ ${success} berhasil, ❌ ${failed} gagal)`);
    }
    try {
      await prisma.$executeRawUnsafe(rows[i]);
      success++;
    } catch (rowErr) {
      failed++;
      if (failedSamples.length < 3) {
        const sample = (rowErr.message ?? '').split('\n')[0].substring(0, 120);
        failedSamples.push(`Baris ${i + 1}: ${sample}`);
      }
    }
  }

  console.log(`   📊 Selesai: ✅ ${success} berhasil | ❌ ${failed} gagal dari ${rows.length} baris.`);
  if (failedSamples.length > 0) {
    console.log(`   Contoh error:`);
    failedSamples.forEach((s) => console.log(`     - ${s}`));
  }

  return { success, failed, method: 'row-by-row' };
}

async function main() {
  const prisma = new PrismaClient();
  console.log('🔌 Menghubungkan ke database Supabase baru...');
  await prisma.$connect();
  console.log('✅ Terhubung!\n');
  console.log('='.repeat(55));
  console.log('  MULAI MIGRASI DATA SEMUA TABEL');
  console.log('='.repeat(55));

  const startedAt = Date.now();
  let totalSuccess = 0;
  let totalFailed = 0;
  let totalSkipped = 0;
  const summary = [];

  for (const filename of IMPORT_ORDER) {
    const fullPath = path.join(DOWNLOADS_DIR, filename);

    if (!fs.existsSync(fullPath)) {
      console.log(`\n⚠️  File tidak ditemukan, dilewati: ${filename}`);
      totalSkipped++;
      summary.push({ filename, status: 'NOT FOUND' });
      continue;
    }

    const t0 = Date.now();
    try {
      const result = await importFile(prisma, fullPath);
      const dur = ((Date.now() - t0) / 1000).toFixed(1);

      if (result.skipped) {
        totalSkipped++;
        summary.push({ filename, status: 'EMPTY' });
      } else {
        totalSuccess++;
        summary.push({
          filename,
          status: result.failed > 0 ? 'PARTIAL' : 'OK',
          method: result.method,
          success: result.success,
          failed: result.failed,
          duration: dur + 's',
        });
      }
    } catch (err) {
      totalFailed++;
      console.error(`   ❌ Error fatal pada ${filename}:`, err.message?.split('\n')[0]);
      summary.push({ filename, status: 'FATAL ERROR' });
    }
  }

  const totalDuration = ((Date.now() - startedAt) / 1000 / 60).toFixed(2);

  console.log('\n' + '='.repeat(55));
  console.log('  RINGKASAN MIGRASI DATA');
  console.log('='.repeat(55));
  console.log(`  Durasi total   : ${totalDuration} menit`);
  console.log(`  File berhasil  : ${totalSuccess}`);
  console.log(`  File gagal     : ${totalFailed}`);
  console.log(`  File dilewati  : ${totalSkipped}`);
  console.log('-'.repeat(55));

  summary.forEach((s) => {
    const extra =
      s.method === 'row-by-row'
        ? `(${s.success} baris OK, ${s.failed} baris skip)`
        : s.method === 'bulk'
        ? '(bulk)'
        : '';
    console.log(`  [${(s.status + '      ').slice(0, 9)}] ${s.filename} ${extra}`);
  });

  console.log('='.repeat(55));
  console.log('\n🎉 Migrasi data selesai!');
  console.log('Selanjutnya, jalankan: npm run dev — lalu cek datanya.\n');

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('❌ Error fatal:', err.message);
  process.exit(1);
});
