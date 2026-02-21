"""
/graph endpoints: knowledge graph for a document.
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.orm import User, Document, KnowledgeNode, KnowledgeEdge
from app.models.schemas import GraphResponse, GraphNode, GraphEdge
from app.services import graph_builder

router = APIRouter(prefix="/graph", tags=["graph"])


@router.post("/{doc_id}/build", status_code=202)
async def trigger_graph_build(
    doc_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Trigger knowledge graph extraction for a document (async)."""
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    if doc.status != "ready":
        raise HTTPException(400, "Document still processing")

    background_tasks.add_task(_build_graph_bg, doc_id)
    return {"message": "Graph build started", "doc_id": doc_id}


@router.get("/{doc_id}", response_model=GraphResponse)
def get_graph(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify ownership
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    nodes = db.query(KnowledgeNode).filter(KnowledgeNode.document_id == doc_id).all()
    edges = db.query(KnowledgeEdge).filter(KnowledgeEdge.document_id == doc_id).all()

    return GraphResponse(
        document_id=doc_id,
        nodes=[GraphNode(id=str(n.id), label=n.label, node_type=n.node_type) for n in nodes],
        edges=[
            GraphEdge(id=str(e.id), source=str(e.source_id), target=str(e.target_id), relation=e.relation)
            for e in edges
        ],
    )


async def _build_graph_bg(doc_id: str):
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        await graph_builder.build_graph(db, doc_id)
    finally:
        db.close()
