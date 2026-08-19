import logging
from fastapi import APIRouter, HTTPException
from app.schemas import QARequest, QAResponse, Source, Location
from app.services.rag_service import rag_service

logger = logging.getLogger("qa_route")
router = APIRouter()

@router.post("/v1/qa", response_model=QAResponse)
def answer_question(request: QARequest):
    logger.info(f"Received QA request: {request.request_id}")
    try:
        result = rag_service.answer_question(
            query=request.question,
            document_ids=request.document_ids,
            request_id=request.request_id,
            conversation_context=request.conversation_context
        )
        
        sources = [
            Source(
                source_id=s.get("source_id", "unknown"),
                document_id=s.get("document_id", "unknown"),
                document_name=s.get("document_name", "Unknown Document"),
                location=Location(**s.get("location", {})),
                excerpt=s.get("excerpt", "")
            ) for s in result.get("sources", [])
        ]
        
        return QAResponse(
            request_id=request.request_id,
            answer=result["answer"],
            sources=sources
        )
    except Exception as e:
        logger.error(f"Error processing request {request.request_id}: {str(e)}")
        # Exception handling per Workstream K: status-code mapping, no stack traces
        raise HTTPException(status_code=500, detail="Internal server error")
