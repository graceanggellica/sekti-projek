const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = 'mariaingewatisamsungm10@gmail.com';
  console.log(`Checking user with email: ${email}`);
  const user = await prisma.users.findUnique({
    where: { email },
  });
  if (user) {
    console.log('✅ User found in database:', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      passwordHash: user.password ? '[HAS VALUE]' : '[EMPTY]',
    });
  } else {
    console.log('❌ User NOT found in database!');
    const totalUsers = await prisma.users.count();
    console.log(`Total users in database: ${totalUsers}`);
  }
  await prisma.$disconnect();
}

main().catch(console.error);
