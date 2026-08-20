import { Router } from 'express';
import { conversationController } from '../controllers/conversation.controller';
import { sseLimiter, qaLimiter } from '../../middleware/rate-limit.middleware';

const router = Router();

router.post('/', conversationController.create);
router.get('/', conversationController.list);

// Conversation specific routes
router.get('/:id', conversationController.get);
router.patch('/:id', conversationController.rename);
router.delete('/:id', conversationController.delete);

// Conversation-Document linking
router.post('/:id/documents', conversationController.addDocument);
router.delete('/:id/documents/:documentId', conversationController.removeDocument);

// Q&A and Streaming
router.post('/:id/stream', sseLimiter, qaLimiter, conversationController.askQuestionStream);

export default router;
