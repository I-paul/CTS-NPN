import * as dotenv from 'dotenv';
dotenv.config();

import prisma from './src/integrations/postgres/prisma';

async function main() {
  const user = await prisma.user.upsert({
    where: { id: 'default-user' },
    update: {},
    create: { id: 'default-user' },
  });
  console.log('Created default user:', user);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
