import logging
from app.rag_pipeline import RAGPipeline

logger = logging.getLogger("rag_service")

class RAGService:
    def __init__(self):
        logger.info("Initializing RAGPipeline...")
        self.pipeline = RAGPipeline()
        logger.info("RAGPipeline initialized.")

    def answer_question(self, query: str, document_ids: list = None, request_id: str = "unknown", conversation_context: dict = None) -> dict:
        logger.info(f"Answering query with document filter: {document_ids}")
        result = self.pipeline.answer(query, document_ids=document_ids, request_id=request_id, conversation_context=conversation_context)
        return result

# Singleton instance
rag_service = RAGService()
