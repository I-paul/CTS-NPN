import prisma from '../integrations/postgres/prisma';
import { Conversation, Prisma } from '@prisma/client';

export class ConversationRepository {
  async create(data: Prisma.ConversationUncheckedCreateInput): Promise<Conversation> {
    return prisma.conversation.create({ data });
  }

  async findById(id: string): Promise<Conversation | null> {
    return prisma.conversation.findUnique({ where: { id } });
  }

  async findByUserId(userId: string): Promise<Conversation[]> {
    return prisma.conversation.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async delete(id: string): Promise<void> {
    await prisma.conversation.delete({ where: { id } });
  }

  async updateTitle(id: string, title: string): Promise<Conversation> {
    return prisma.conversation.update({
      where: { id },
      data: { title }
    });
  }

  async linkDocument(conversationId: string, documentId: string): Promise<void> {
    await prisma.conversationDocument.upsert({
      where: {
        conversationId_documentId: { conversationId, documentId }
      },
      create: { conversationId, documentId },
      update: {}
    });
  }

  async unlinkDocument(conversationId: string, documentId: string): Promise<void> {
    await prisma.conversationDocument.delete({
      where: {
        conversationId_documentId: { conversationId, documentId }
      }
    });
  }

  async getLinkedDocuments(conversationId: string) {
    return prisma.conversationDocument.findMany({
      where: { conversationId },
      include: { document: true }
    });
  }
}

export const conversationRepository = new ConversationRepository();
