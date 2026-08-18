from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import os
import logging
from pathlib import Path

from app.ingestion.ingestion import run_ingestion
from app.embedding.embedding import EmbeddingGenerator
from app.database.chroma_store import ChromaStore

logger = logging.getLogger(__name__)
router = APIRouter()

class IngestRequest(BaseModel):
    document_id: str
    file_path: str

@router.post("/v1/ingest")
async def ingest_document(req: IngestRequest):
    if not os.path.exists(req.file_path):
        raise HTTPException(status_code=400, detail=f"File not found: {req.file_path}")

    try:
        output_file = f"data/structured/{req.document_id}_chunks.json"
        
        # 1. Extraction, Structuring, and Chunking
        logger.info(f"Starting ingestion for {req.document_id} from {req.file_path}")
        chunks = run_ingestion(pdf_path=req.file_path, output_path=output_file, document_id=req.document_id)
        
        # 2. Embedding
        logger.info(f"Generating embeddings for {req.document_id}")
        embedding_gen = EmbeddingGenerator()
        embedding_output_file = f"data/embeddings/{req.document_id}_embeddings.json"
        embedded_records = embedding_gen.generate(chunks_data=chunks, output_path=embedding_output_file)
        
        # 3. Chroma Storage
        logger.info(f"Storing embeddings in Chroma for {req.document_id}")
        chroma_store = ChromaStore()
        chroma_store.store(records=embedded_records, document_id=req.document_id)
        
        logger.info(f"Successfully ingested {req.document_id}")
        
        return {"status": "success", "document_id": req.document_id, "chunks_processed": len(embedded_records)}
    except Exception as e:
        logger.error(f"Ingestion failed for {req.document_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
