"""
/ingest endpoint: upload file → parse → embed → store in pgvector.
"""
import os
import uuid
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.core.config import get_settings
from app.models.orm import User, Document, Chunk
from app.models.schemas import DocumentOut
from app.services.parser import parse_document
from app.services.embedder import embed_texts
from typing import List

router = APIRouter(prefix="/ingest", tags=["ingest"])
settings = get_settings()

ALLOWED_TYPES = {"pdf", "docx", "doc", "txt", "md"}


@router.post("/", response_model=DocumentOut, status_code=201)
async def ingest_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = Path(file.filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED_TYPES:
        raise HTTPException(400, f"Unsupported file type: .{ext}. Allowed: {ALLOWED_TYPES}")

    # Size check
    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.max_upload_size_mb:
        raise HTTPException(400, f"File too large ({size_mb:.1f} MB). Max: {settings.max_upload_size_mb} MB")

    # Save file
    upload_dir = Path(settings.upload_dir) / str(current_user.id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4()}.{ext}"
    file_path = upload_dir / safe_name
    file_path.write_bytes(content)

    # Create document record
    doc = Document(
        user_id=current_user.id,
        filename=safe_name,
        original_name=file.filename,
        file_type=ext,
        status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Process in background
    background_tasks.add_task(_process_document, str(doc.id), str(file_path), ext, str(current_user.id))

    return DocumentOut.model_validate(doc)


async def _process_document(doc_id: str, file_path: str, ext: str, user_id: str):
    """Parse → embed → store chunks. Runs as background task."""
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        chunks_data, page_count = parse_document(file_path, ext)
        if not chunks_data:
            _mark_status(db, doc_id, "error")
            return

        # Embed all chunks in batches
        texts = [c["content"] for c in chunks_data]
        embeddings = embed_texts(texts)

        # Bulk insert chunks
        chunk_objects = [
            Chunk(
                document_id=doc_id,
                content=c["content"],
                page_no=c["page_no"],
                chunk_index=c["chunk_index"],
                embedding=embeddings[i],
            )
            for i, c in enumerate(chunks_data)
        ]
        db.bulk_save_objects(chunk_objects)

        # Update document metadata
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.page_count = page_count
            doc.chunk_count = len(chunks_data)
            doc.status = "ready"
        db.commit()
    except Exception as e:
        _mark_status(db, doc_id, "error")
        print(f"[Ingest Error] doc_id={doc_id}: {e}")
    finally:
        db.close()


def _mark_status(db: Session, doc_id: str, status: str):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if doc:
        doc.status = status
        db.commit()


@router.get("/", response_model=List[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    docs = db.query(Document).filter(Document.user_id == current_user.id).order_by(Document.created_at.desc()).all()
    return [DocumentOut.model_validate(d) for d in docs]


@router.delete("/{doc_id}", status_code=204)
def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    db.delete(doc)
    db.commit()
