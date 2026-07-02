/**
 * sync_auth_user.js
 * 
 * Script untuk membuat user di Supabase Auth (auth.users) menggunakan ID yang sama
 * dengan yang ada di public.users (hasil restore SQL).
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Harap pastikan NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env sudah benar.');
  process.exit(1);
}

const prisma = new PrismaClient();
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.log('Penggunaan: node scripts/sync_auth_user.js <email> <password_baru>');
    process.exit(1);
  }

  const email = args[0].trim();
  const password = args[1].trim();

  console.log(`🔍 Mencari user dengan email: ${email} di public.users...`);
  const user = await prisma.users.findUnique({
    where: { email },
  });

  if (!user) {
    console.error(`❌ User dengan email ${email} tidak ditemukan di database public.users.`);
    console.log('Pastikan data SQL users_rows.sql sudah diimport.');
    process.exit(1);
  }

  console.log(`✅ User ditemukan!`);
  console.log(`   ID    : ${user.id}`);
  console.log(`   Nama  : ${user.name}`);
  console.log(`   Role  : ${user.role}`);
  console.log(`\n⏳ Mencoba mendaftarkan user ke Supabase Auth dengan ID yang sama...`);

  // Kita gunakan auth.admin untuk membuat user dengan ID kustom
  const { data, error } = await supabase.auth.admin.createUser({
    id: user.id,
    email: email,
    password: password,
    email_confirm: true,
    user_metadata: { name: user.name }
  });

  if (error) {
    if (error.message.includes('already exists') || error.message.includes('unique')) {
      console.log(`⚠️ User ini sepertinya sudah terdaftar di Supabase Auth.`);
      console.log(`   Mencoba memperbarui password-nya saja...`);
      const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
        password: password,
        email_confirm: true,
      });

      if (updateError) {
        console.error(`❌ Gagal memperbarui password user di Supabase Auth:`, updateError.message);
      } else {
        console.log(`🎉 BERHASIL! Password user di Supabase Auth telah diperbarui.`);
        console.log(`Silakan coba login menggunakan email: ${email} dan password baru Anda.`);
      }
    } else {
      console.error(`❌ Gagal menyelaraskan user ke Supabase Auth:`, error.message);
    }
  } else {
    console.log(`🎉 BERHASIL! User telah diselaraskan ke Supabase Auth.`);
    console.log(`Silakan coba login sekarang menggunakan:`);
    console.log(`   Email   : ${email}`);
    console.log(`   Password: ${password}`);
  }

  await prisma.$disconnect();
}

main().catch(console.error);
