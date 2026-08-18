import prisma from '../integrations/postgres/prisma';
import { QARequest, Prisma } from '@prisma/client';

export class QARequestRepository {
  async create(data: Prisma.QARequestUncheckedCreateInput): Promise<QARequest> {
    return prisma.qARequest.create({ data });
  }

  async updateStatus(requestId: string, status: string, errorCode?: string): Promise<QARequest> {
    return prisma.qARequest.update({
      where: { requestId },
      data: { 
        status, 
        errorCode,
        completedAt: status === 'completed' || status === 'failed' ? new Date() : undefined
      }
    });
  }

  async findById(requestId: string): Promise<QARequest | null> {
    return prisma.qARequest.findUnique({ where: { requestId } });
  }
}

export const qaRequestRepository = new QARequestRepository();
