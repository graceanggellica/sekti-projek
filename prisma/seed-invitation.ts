// Script untuk insert kode invitation default
// Jalankan dengan: npx tsx prisma/seed-invitation.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding invitation codes...');

  // Insert kode invitation default
  const invitationCode = await prisma.invitationCode.upsert({
    where: { code: 'SEKTI2025' },
    update: {},
    create: {
      code: 'SEKTI2025',
      is_active: true,
      max_uses: null, // unlimited
      used_count: 0,
      expires_at: null, // never expires
    },
  });

  console.log('✅ Invitation code created:', invitationCode);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding invitation codes:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

