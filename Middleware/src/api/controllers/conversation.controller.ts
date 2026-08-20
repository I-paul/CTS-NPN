import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { conversationRepository } from '../../repositories/conversation.repository';
import { documentRepository } from '../../repositories/document.repository';
import { messageRepository } from '../../repositories/message.repository';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../errors/AppError';
import { qaOrchestrator } from '../../orchestrators/qa.orchestrator';

export class ConversationController {
  
  create = asyncHandler(async (req: Request, res: Response) => {
    const { title } = req.body;
    const conversation = await conversationRepository.create({
      userId: "default-user",
      title: title || 'New Conversation'
    });
    res.status(201).json({ conversation });
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    const conversations = await conversationRepository.findByUserId("default-user");
    res.json({ conversations });
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const conversation = await conversationRepository.findById((req.params.id as string));
    const messages = await messageRepository.findByConversationId((req.params.id as string));
    const documents = await conversationRepository.getLinkedDocuments((req.params.id as string));
    
    res.json({ conversation, messages, documents });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    await conversationRepository.delete((req.params.id as string));
    res.status(204).send();
  });

  rename = asyncHandler(async (req: Request, res: Response) => {
    const { title } = req.body;
    if (typeof title !== 'string') throw new BadRequestError('title is required and must be a string');
    
    const trimmedTitle = title.trim();
    if (trimmedTitle.length === 0 || trimmedTitle.length > 100) {
      throw new BadRequestError('title must be between 1 and 100 characters');
    }
    
    // The requireOwnership middleware already checked existence and ownership.
    const conversation = await conversationRepository.updateTitle(req.params.id as string, trimmedTitle);
    res.json({ conversation });
  });

  addDocument = asyncHandler(async (req: Request, res: Response) => {
    const { documentId } = req.body;
    if (!documentId) throw new BadRequestError('documentId is required');

    // Authorize document ownership before linking
    const document = await documentRepository.findById(documentId);
    if (!document) throw new NotFoundError('Document not found');
    if (document.ownerId !== "default-user") throw new ForbiddenError('Cannot link a document you do not own');

    await conversationRepository.linkDocument((req.params.id as string), documentId);
    res.status(201).send();
  });

  removeDocument = asyncHandler(async (req: Request, res: Response) => {
    const { documentId } = req.params;
    await conversationRepository.unlinkDocument((req.params.id as string), documentId as string);
    res.status(204).send();
  });

  askQuestionStream = asyncHandler(async (req: Request, res: Response) => {
    const valStart = performance.now();
    const { question } = req.body;
    if (!question) throw new BadRequestError('Question is required');
    (req as any).validationDuration = performance.now() - valStart;

    const conversationId = (req.params.id as string);
    const userId = "default-user";
    const correlationId = req.correlationId;

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders(); // flush the headers to establish SSE

    const onEvent = (event: any) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    try {
      await qaOrchestrator.handleQuestionStream(
        userId, 
        conversationId, 
        question, 
        correlationId,
        onEvent,
        {
          auth: (req as any).authDuration || 0,
          authorization: (req as any).authzDuration || 0,
          validation: (req as any).validationDuration || 0
        }
      );
      res.end();
    } catch (error) {
      req.log.error({ error, conversationId }, 'QA Stream Error');
      // If headers are already sent, we can't send a normal JSON error response,
      // the error event was already pushed down the stream by the orchestrator.
      res.end();
    }
  });
}

export const conversationController = new ConversationController();
