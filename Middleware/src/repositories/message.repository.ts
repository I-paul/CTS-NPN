import prisma from '../integrations/postgres/prisma';
import { Message, Prisma } from '@prisma/client';

export class MessageRepository {
  async create(data: Prisma.MessageUncheckedCreateInput): Promise<Message> {
    return prisma.message.create({ data });
  }

  async findByConversationId(conversationId: string): Promise<Message[]> {
    return prisma.message.findMany({ 
      where: { conversationId },
      orderBy: { createdAt: 'asc' } 
    });
  }
}

export const messageRepository = new MessageRepository();
