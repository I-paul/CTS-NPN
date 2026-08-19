import { Router } from 'express';
import { conversationController } from '../controllers/conversation.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireOwnership } from '../../middleware/authorization.middleware';
import { sseLimiter, qaLimiter } from '../../middleware/rate-limit.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/', conversationController.create);
router.get('/', conversationController.list);

// Conversation specific routes
router.get('/:id', requireOwnership('conversation'), conversationController.get);
router.patch('/:id', requireOwnership('conversation'), conversationController.rename);
router.delete('/:id', requireOwnership('conversation'), conversationController.delete);

// Conversation-Document linking
router.post('/:id/documents', requireOwnership('conversation'), conversationController.addDocument);
router.delete('/:id/documents/:documentId', requireOwnership('conversation'), conversationController.removeDocument);

// Q&A and Streaming
router.post('/:id/stream', requireOwnership('conversation'), sseLimiter, qaLimiter, conversationController.askQuestionStream);

export default router;
