import crypto from 'crypto';
const uuidv4 = () => crypto.randomUUID();
import { aiServiceClient } from '../integrations/ai-service/AiServiceClient';
import { conversationRepository } from '../repositories/conversation.repository';
import { messageRepository } from '../repositories/message.repository';
import { qaRequestRepository } from '../repositories/qa-request.repository';
import { NotFoundError, ConflictError, BadGatewayError, GatewayTimeoutError } from '../errors/AppError';

export class QAOrchestrator {
  async handleQuestionStream(
    userId: string,
    conversationId: string,
    question: string,
    correlationId: string,
    onEvent: (event: any) => void
  ): Promise<void> {
    
    // 1. Load conversation + relevant state
    const conversation = await conversationRepository.findById(conversationId);
    if (!conversation) throw new NotFoundError('Conversation not found');

    const linkedDocs = await conversationRepository.getLinkedDocuments(conversationId);
    
    // Check if any documents are still processing
    const processingDocs = linkedDocs.filter((cd: any) => cd.document.status !== 'READY');
    if (processingDocs.length > 0) {
      throw new ConflictError('Cannot ask questions while documents are still processing');
    }

    const documentIds = linkedDocs.map((cd: any) => cd.documentId);
    const recentMessages = await messageRepository.findByConversationId(conversationId);

    // 2. Persist the user message BEFORE calling AI service
    await messageRepository.create({
      conversationId,
      role: 'user',
      content: question
    });

    const requestId = uuidv4();
    await qaRequestRepository.create({
      requestId,
      conversationId,
      status: 'started'
    });

    // 3. Build minimal AI request
    const aiRequest = {
      request_id: requestId,
      conversation_id: conversationId,
      user_id: userId,
      question,
      document_ids: documentIds,
      conversation_context: {
        recent_messages: recentMessages.map(m => ({ role: m.role, content: m.content })).slice(-5)
      },
      options: { stream: true }
    };

    let fullAnswer = '';
    const collectedSources: any[] = [];

    try {
      // 4. Call AiServiceClient and forward events
      const stream = aiServiceClient.streamAnswer(aiRequest);
      
      for await (const event of stream) {
        if (event.type === 'token' && event.text) {
          fullAnswer += event.text;
        } else if (event.type === 'source' && event.data) {
          collectedSources.push(event.data);
        }
        
        // Forward as-is
        onEvent(event);
      }

      // 5. On completion, persist final assistant answer
      const sourcesJson = collectedSources.length > 0 ? collectedSources : undefined;
      await messageRepository.create({
        conversationId,
        role: 'assistant',
        content: fullAnswer.trim(),
        sources: sourcesJson
      });

      await qaRequestRepository.updateStatus(requestId, 'completed');

    } catch (error: any) {
      // Handle AI Service Errors explicitly (502, 503, 504 mapping)
      // For this prototype, we'll map generic timeout to 504 and others to 502
      let errorCode = '502';
      if (error.name === 'TimeoutError' || error.message?.includes('timeout')) {
        errorCode = '504';
      }
      
      await qaRequestRepository.updateStatus(requestId, 'failed', errorCode);
      
      // Send error event down the stream so client knows it failed
      onEvent({ type: 'error', error: 'AI Service Error' });
      throw error; // Let caller log it
    }
  }
}

export const qaOrchestrator = new QAOrchestrator();
