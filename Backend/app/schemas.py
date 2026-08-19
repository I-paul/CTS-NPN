from pydantic import BaseModel
from typing import List, Optional

class QARequest(BaseModel):
    request_id: str
    document_ids: List[str]
    conversation_context: Optional[list] = None
    question: str

class Location(BaseModel):
    page: Optional[int] = None
    section: Optional[str] = None

class Source(BaseModel):
    source_id: str
    document_id: str
    document_name: str
    location: Location
    excerpt: str

class QAResponse(BaseModel):
    request_id: str
    answer: str
    sources: List[Source]
