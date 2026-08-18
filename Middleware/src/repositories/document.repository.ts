import prisma from '../integrations/postgres/prisma';
import { Document, Prisma } from '@prisma/client';

export class DocumentRepository {
  async create(data: Prisma.DocumentUncheckedCreateInput): Promise<Document> {
    return prisma.document.create({ data });
  }

  async findById(id: string): Promise<Document | null> {
    return prisma.document.findUnique({ where: { id } });
  }

  async findByOwnerId(ownerId: string): Promise<Document[]> {
    return prisma.document.findMany({ where: { ownerId }, orderBy: { createdAt: 'desc' } });
  }

  async updateStatus(id: string, status: string, error?: string): Promise<Document> {
    return prisma.document.update({
      where: { id },
      data: { status, error }
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.document.delete({ where: { id } });
  }
}

export const documentRepository = new DocumentRepository();
