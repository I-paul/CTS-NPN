import prisma from './integrations/postgres/prisma';
import jwt from 'jsonwebtoken';
import fs from 'fs';

async function main() {
  const userId = '123e4567-e89b-12d3-a456-426614174000';
  const conversationId = 'c0a80121-7275-1811-8172-75f111810000';
  
  await prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId
    }
  });

  await prisma.conversation.upsert({
    where: { id: conversationId },
    update: {},
    create: {
      id: conversationId,
      userId: userId,
      title: 'Test Convo'
    }
  });

  const token = jwt.sign({ id: userId }, 'super_secret_key_prototype_only_change_in_prod');
  
  fs.writeFileSync('token.txt', token);
  fs.writeFileSync('convo.txt', conversationId);
  
  console.log('Token and convo generated.');
}

main().catch(e => {
  console.error(e);
}).finally(() => prisma.$disconnect());
