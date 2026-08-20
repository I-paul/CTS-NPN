import { Router } from 'express';
import multer from 'multer';
import { documentController } from '../controllers/document.controller';
import { uploadLimiter } from '../../middleware/rate-limit.middleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

router.post('/', uploadLimiter, upload.single('file'), documentController.upload);
router.get('/', documentController.list);
router.get('/:id', documentController.get);
router.get('/:id/status', documentController.getStatus);
router.delete('/:id', documentController.delete);

export default router;
