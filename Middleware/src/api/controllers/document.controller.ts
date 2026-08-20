import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { documentRepository } from '../../repositories/document.repository';
import { documentStore } from '../../integrations/document-store/DocumentStore';
import { BadRequestError, NotFoundError } from '../../errors/AppError';
// In a real app we'd trigger ingestion asynchronously, but per spec: "Trigger Python ingestion (synchronous call is fine for this prototype)"
import { ingestionOrchestrator } from '../../orchestrators/ingestion.orchestrator';

export class DocumentController {
  
  upload = asyncHandler(async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) {
      throw new BadRequestError('No file provided');
    }

    const userId = "default-user";
    
    // Store original in document store
    const storageKey = await documentStore.put(file.buffer, file.originalname);

    // Write PostgreSQL metadata with status=PROCESSING
    const document = await documentRepository.create({
      ownerId: userId,
      filename: file.originalname,
      contentType: file.mimetype,
      size: file.size || 0,
      storageKey,
      status: 'PROCESSING'
    });

    // Fire off ingestion. We can await it if we want it completely synchronous,
    // or let it run in background and return 202. The spec says "Trigger Python ingestion (synchronous call is fine)"
    // For better UX, we could return immediately and ingest in background, but let's await for simplicity of prototype state,
    // or run it unawaited. I'll run it asynchronously to not block the request for huge files, updating status later.
    ingestionOrchestrator.processDocument(document.id, storageKey).catch(err => {
      req.log.error({ err, documentId: document.id }, 'Ingestion failed');
    });

    res.status(202).json({ 
      document: {
        ...document,
        name: document.filename,
        size: document.size,
        status: document.status.toLowerCase(),
      } 
    });
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    const documents = await documentRepository.findByOwnerId("default-user");
    res.json({ 
      documents: documents.map(doc => ({
        ...doc,
        name: doc.filename,
        size: doc.size,
        status: doc.status.toLowerCase(),
      })) 
    });
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const document = await documentRepository.findById((req.params.id as string));
    if (!document) throw new NotFoundError();
    res.json({ 
      document: {
        ...document,
        name: document.filename,
        size: document.size,
        status: document.status.toLowerCase(),
      }
    }); 
  });

  getStatus = asyncHandler(async (req: Request, res: Response) => {
    const document = await documentRepository.findById((req.params.id as string));
    res.json({ status: document?.status?.toLowerCase(), error: document?.error });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const document = await documentRepository.findById((req.params.id as string));
    if (!document) throw new NotFoundError();
    
    await documentStore.delete(document.storageKey);
    await documentRepository.delete(document.id);
    
    res.status(204).send();
  });
}

export const documentController = new DocumentController();
