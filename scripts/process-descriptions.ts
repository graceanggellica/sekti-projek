// File: src/scripts/process-descriptions.ts

import { PrismaClient } from "@prisma/client";
import { generateDetailedDescription } from "@/lib/xapi/description-generator";

// Inisialisasi Prisma Client untuk berinteraksi dengan database
const prisma = new PrismaClient();

async function main() {
  console.log("Memulai proses pembuatan deskripsi aktivitas...");

  // 1. Cari semua statement yang belum memiliki deskripsi.
  //    Kita batasi 100 per proses agar tidak terlalu berat.
  const unprocessedStatements = await prisma.xapiStatement.findMany({
    where: {
      description: null, // Kunci: cari yang relasinya ke ActivityDescription masih kosong
    },
    include: {
      // Ambil data terkait yang dibutuhkan oleh fungsi penerjemah
      user: { select: { name: true } },
      verb: { select: { display: true } },
      object: { select: { display: true, type: true } },
    },
    take: 100,
  });

  if (unprocessedStatements.length === 0) {
    console.log("Tidak ada aktivitas baru untuk diproses. Selesai.");
    return;
  }

  console.log(`Ditemukan ${unprocessedStatements.length} aktivitas baru untuk diproses.`);

  // 2. Loop setiap statement yang belum diproses.
  for (const statement of unprocessedStatements) {
    try {
      // Panggil "otak" penerjemah kita
      const descriptionText = generateDetailedDescription(statement);

      // 3. Simpan hasilnya ke dalam tabel activity_descriptions
      await prisma.activityDescription.create({
        data: {
          description: descriptionText,
          // Hubungkan deskripsi ini dengan statement aslinya
          statement: {
            connect: {
              id: statement.id,
            },
          },
        },
      });
      console.log(`-> Deskripsi untuk statement ${statement.id} berhasil dibuat.`);
    } catch (error) {
      console.error(`Gagal memproses statement ${statement.id}:`, error);
    }
  }

  console.log("Proses batch selesai.");
}

// Jalankan fungsi utama dan pastikan koneksi ke database selalu ditutup,
// baik itu berhasil maupun gagal.
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

