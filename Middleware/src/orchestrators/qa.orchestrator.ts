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
    onEvent: (event: any) => void,
    middlewareDurations: { auth: number; authorization: number; validation: number } = { auth: 0, authorization: 0, validation: 0 }
  ): Promise<void> {
    const totalStart = performance.now();
    const requestId = uuidv4();
    const stageDurations: Record<string, number> = {
      auth: Math.round(middlewareDurations.auth),
      authorization: Math.round(middlewareDurations.authorization),
      validation: Math.round(middlewareDurations.validation)
    };

    const emitLog = (event: string, durationMs: number) => {
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'node',
        request_id: requestId,
        event,
        duration_ms: Math.round(durationMs)
      }));
    };

    // Emit logs for the middleware stages that already completed
    emitLog('auth_completed', stageDurations.auth);
    emitLog('authorization_completed', stageDurations.authorization);
    emitLog('validation_completed', stageDurations.validation);

    const recordStage = (stageName: string, start: number) => {
      const dur = performance.now() - start;
      stageDurations[stageName] = Math.round(dur);
      emitLog(`${stageName}_completed`, dur);
    };

    try {
      // 1. Load conversation + relevant state
      const loadStart = performance.now();
      const conversation = await conversationRepository.findById(conversationId);
      if (!conversation) throw new NotFoundError('Conversation not found');

      const linkedDocs = await conversationRepository.getLinkedDocuments(conversationId);
      
      const processingDocs = linkedDocs.filter((cd: any) => cd.document.status !== 'READY');
      if (processingDocs.length > 0) {
        throw new ConflictError('Cannot ask questions while documents are still processing');
      }

      const documentIds = linkedDocs.map((cd: any) => cd.documentId);
      const recentMessages = await messageRepository.findByConversationId(conversationId);
      recordStage('conversation_load', loadStart);

      // 2. Persist the user message BEFORE calling AI service
      const userMsgStart = performance.now();
      await messageRepository.create({
        conversationId,
        role: 'user',
        content: question
      });
      recordStage('user_message_save', userMsgStart);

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

      // 4. Call AiServiceClient and forward events
      const aiStart = performance.now();
      try {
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
        recordStage('ai_service_call', aiStart);

        // 5. On completion, persist final assistant answer
        const persistStart = performance.now();
        const sourcesJson = collectedSources.length > 0 ? collectedSources : undefined;
        await messageRepository.create({
          conversationId,
          role: 'assistant',
          content: fullAnswer.trim(),
          sources: sourcesJson
        });
        recordStage('assistant_message_persist', persistStart);

        await qaRequestRepository.updateStatus(requestId, 'completed');

        // QA Request Completed Summary
        const totalDur = performance.now() - totalStart;
        console.log(JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'info',
          service: 'node',
          request_id: requestId,
          event: 'qa_request_completed',
          total_duration_ms: Math.round(totalDur),
          stage_durations_ms: stageDurations
        }));

      } catch (error: any) {
        // Handle AI Service Errors explicitly (502, 503, 504 mapping)
        let errorCode = '502';
        if (error.name === 'TimeoutError' || error.message?.includes('timeout')) {
          errorCode = '504';
        }
        
        await qaRequestRepository.updateStatus(requestId, 'failed', errorCode);
        onEvent({ type: 'error', error: 'AI Service Error' });
        throw error;
      }
    } catch (error: any) {
      const failedStage = Object.keys(stageDurations).length === 3 ? 'conversation_load' 
                        : Object.keys(stageDurations).length === 4 ? 'user_message_save'
                        : Object.keys(stageDurations).length === 5 ? 'ai_service_call'
                        : Object.keys(stageDurations).length === 6 ? 'assistant_message_persist'
                        : 'unknown';
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'node',
        request_id: requestId,
        event: 'qa_request_failed',
        failed_stage: failedStage,
        duration_ms: Math.round(performance.now() - totalStart)
      }));
      throw error;
    }
  }
}

export const qaOrchestrator = new QAOrchestrator();
