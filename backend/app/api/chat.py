"""
/chat endpoint: RAG-powered Q&A with source attribution.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.orm import User
from app.models.schemas import ChatRequest, ChatResponse, Source
from app.services.rag import hybrid_search
from app.services import llm

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
async def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Retrieve relevant chunks via hybrid search
    chunks = hybrid_search(
        db=db,
        query=payload.message,
        user_id=str(current_user.id),
        document_ids=payload.document_ids,
        top_k=7,
    )

    if not chunks:
        return ChatResponse(
            answer="Yüklü belgelerinizde bu soruyla ilgili bilgi bulunamadı. Önce belge yükleyin.",
            sources=[],
            model="none",
        )

    from app.core.config import get_settings
    settings = get_settings()

    # Generate answer
    answer = await llm.generate(payload.message, chunks)

    sources = [
        Source(
            doc_id=c["doc_id"],
            document_name=c["doc_name"],
            page_no=c["page_no"],
            chunk_id=c["chunk_id"],
            excerpt=c["content"][:200] + ("..." if len(c["content"]) > 200 else ""),
        )
        for c in chunks[:5]
    ]

    return ChatResponse(answer=answer, sources=sources, model=settings.ollama_model)
