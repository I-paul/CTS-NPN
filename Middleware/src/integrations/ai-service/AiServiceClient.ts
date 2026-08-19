import path from 'path';
import { env as config } from '../../config/env';
import { Agent } from 'undici';

export interface AiRequest {
  request_id: string;
  conversation_id: string;
  user_id: string;
  question: string;
  document_ids: string[];
  conversation_context: {
    recent_messages: { role: string; content: string }[];
  };
  options: {
    stream: boolean;
  };
}

export interface AiEvent {
  type: 'request_started' | 'ai_status' | 'token' | 'source' | 'completed' | 'error';
  request_id?: string;
  text?: string;
  data?: any;
  usage?: any;
  error?: string;
}

export class AiServiceClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor() {
    this.baseUrl = config.AI_SERVICE_URL;
    this.timeoutMs = config.AI_SERVICE_TIMEOUT_MS;
  }

  async *streamAnswer(request: AiRequest): AsyncIterable<AiEvent> {
    const payload = {
      request_id: request.request_id,
      question: request.question,
      document_ids: request.document_ids,
      conversation_context: request.conversation_context.recent_messages
    };

    console.log(`[AI Client] Sending request to Python service:`, `${this.baseUrl}/v1/qa`);

    yield { type: 'request_started', request_id: request.request_id };
    yield { type: 'ai_status', text: 'Working through your documents...' };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const aiCallStart = performance.now();
      const response = await fetch(`${this.baseUrl}/v1/qa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const ttfbMs = performance.now() - aiCallStart;
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'node',
        request_id: request.request_id,
        event: 'ai_service_ttfb_ms',
        duration_ms: Math.round(ttfbMs)
      }));

      clearTimeout(timeout);

      if (!response.ok) {
        let errorDetail = `Python service responded with status ${response.status}`;
        try {
          const errBody = await response.json() as any;
          if (errBody && errBody.detail) errorDetail = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
          else if (errBody && errBody.error) errorDetail = typeof errBody.error === 'string' ? errBody.error : JSON.stringify(errBody.error);
        } catch (e) {}
        console.error(`[AI Client] Python service error detail: ${errorDetail}`);
        throw new Error(errorDetail);
      }

      const data = (await response.json()) as any;

      if (data.sources && Array.isArray(data.sources)) {
        for (const source of data.sources) {
          yield { type: 'source', data: source };
        }
      }

      yield { type: 'token', text: data.answer };
      yield { type: 'completed' };
      const totalMs = performance.now() - aiCallStart;
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'node',
        request_id: request.request_id,
        event: 'ai_service_total_ms',
        duration_ms: Math.round(totalMs)
      }));
    } catch (error: any) {
      clearTimeout(timeout);
      console.error('[AI Client] Error calling Python service:', error.message);
      yield { type: 'error', error: error.message };
    }
  }

  async ingestDocument(documentId: string, storageKey: string): Promise<void> {
    const uploadDir = path.resolve(process.cwd(), 'uploads');
    const absolutePath = path.join(uploadDir, storageKey);

    const payload = {
      document_id: documentId,
      file_path: absolutePath
    };

    console.log(`[AI Client] Sending ingest request to Python service:`, `${this.baseUrl}/v1/ingest`);

    const INGEST_TIMEOUT_MS = 1200000; // 20 minutes
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), INGEST_TIMEOUT_MS); 

    try {
      const response = await fetch(`${this.baseUrl}/v1/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        // @ts-ignore - dispatcher is a valid option in Node.js fetch implementation
        dispatcher: new Agent({ headersTimeout: INGEST_TIMEOUT_MS, bodyTimeout: INGEST_TIMEOUT_MS })
      });

      clearTimeout(timeout);

      if (!response.ok) {
        let errorDetail = `Python service responded with status ${response.status}`;
        try {
          const errBody = (await response.json()) as any;
          if (errBody && errBody.detail) errorDetail = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
          else if (errBody && errBody.error) errorDetail = typeof errBody.error === 'string' ? errBody.error : JSON.stringify(errBody.error);
        } catch (e) {
          // ignore parsing error
        }
        throw new Error(errorDetail);
      }
      
      // Consume the response body so the socket can be freed/closed by the Agent
      await response.text().catch(() => {});
      console.log(`[AI Client] Ingest completed successfully for ${documentId}`);
      
    } catch (error: any) {
      clearTimeout(timeout);
      
      const errorMessage = error?.message || String(error);
      if (error?.name === 'AbortError' || errorMessage.includes('timeout') || errorMessage.includes('aborted')) {
         console.error(`[AI Client] Ingest failed for ${documentId}: Ingestion timed out after 20 minutes.`);
         throw new Error('ingestion timed out');
      }
      console.error(`[AI Client] Ingest failed for ${documentId}: ${errorMessage}`);
      throw error;
    }
  }
}

export const aiServiceClient = new AiServiceClient();
