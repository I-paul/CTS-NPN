import { Router } from 'express';
import multer from 'multer';
import { documentController } from '../controllers/document.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireOwnership } from '../../middleware/authorization.middleware';
import { uploadLimiter } from '../../middleware/rate-limit.middleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

router.use(authMiddleware);

router.post('/', uploadLimiter, upload.single('file'), documentController.upload);
router.get('/', documentController.list);
router.get('/:id', requireOwnership('document'), documentController.get);
router.get('/:id/status', requireOwnership('document'), documentController.getStatus);
router.delete('/:id', requireOwnership('document'), documentController.delete);

export default router;
