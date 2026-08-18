import { documentRepository } from '../repositories/document.repository';
import { aiServiceClient } from '../integrations/ai-service/AiServiceClient';

export class IngestionOrchestrator {
  async processDocument(documentId: string, storageKey: string): Promise<void> {
    try {
      // 1. Call the Python service to ingest the document
      await aiServiceClient.ingestDocument(documentId, storageKey);
      
      // 2. On success, Node updates PostgreSQL status=READY
      await documentRepository.updateStatus(documentId, 'READY');
    } catch (error: any) {
      await documentRepository.updateStatus(documentId, 'FAILED', error?.message || 'Ingestion failed');
      throw error; // Re-throw to be logged by caller
    }
  }
}

export const ingestionOrchestrator = new IngestionOrchestrator();
