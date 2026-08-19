import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError, NotFoundError } from '../errors/AppError';
import { documentRepository } from '../repositories/document.repository';
import { conversationRepository } from '../repositories/conversation.repository';

export const requireOwnership = (resourceType: 'conversation' | 'document') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const start = performance.now();
    try {
      if (!req.user) {
        return next(new UnauthorizedError());
      }
      
      const resourceId = (req.params.id as string);
      if (!resourceId) {
        return next(new Error('requireOwnership middleware used on a route without :id parameter'));
      }

      if (resourceType === 'document') {
        const doc = await documentRepository.findById(resourceId);
        if (!doc) {
          return next(new NotFoundError('Document not found'));
        }
        if (doc.ownerId !== req.user.id) {
          return next(new ForbiddenError('Access to this document is forbidden'));
        }
      } else if (resourceType === 'conversation') {
        const conv = await conversationRepository.findById(resourceId);
        if (!conv) {
          return next(new NotFoundError('Conversation not found'));
        }
        if (conv.userId !== req.user.id) {
          return next(new ForbiddenError('Access to this conversation is forbidden'));
        }
      }

      (req as any).authzDuration = performance.now() - start;
      next();
    } catch (error) {
      next(error);
    }
  };
};
