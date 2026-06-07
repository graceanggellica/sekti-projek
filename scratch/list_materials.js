const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.material.findMany({ select: { slug: true, title: true }, orderBy: { created_at: 'asc' } })
  .then(r => { console.log(JSON.stringify(r, null, 2)); })
  .catch(e => console.error(e))
  .finally(() => p.$disconnect());
