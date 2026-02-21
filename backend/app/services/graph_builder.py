"""
Knowledge Graph builder: extract nodes + edges from document chunks via LLM.
"""
import json
import re
from typing import List, Tuple
from sqlalchemy.orm import Session
from app.models.orm import KnowledgeNode, KnowledgeEdge, Chunk
from app.services import llm


async def build_graph(db: Session, document_id: str) -> Tuple[int, int]:
    """
    Extract knowledge graph from document chunks and persist to DB.
    Returns (node_count, edge_count).
    """
    # Get document chunks
    chunks = db.query(Chunk).filter(Chunk.document_id == document_id).all()
    if not chunks:
        return 0, 0

    # Sample up to 10 chunks for graph extraction (to stay within context)
    sampled = chunks[:10]
    full_text = "\n\n".join(c.content for c in sampled)

    # Extract via LLM
    raw = await llm.extract_graph(full_text, document_id)

    # Parse JSON from LLM response
    graph_data = _parse_json_response(raw)
    if not graph_data:
        return 0, 0

    # Clear existing nodes/edges for this document
    existing_nodes = db.query(KnowledgeNode).filter(KnowledgeNode.document_id == document_id).all()
    for n in existing_nodes:
        db.delete(n)
    db.flush()

    # Create nodes
    node_map = {}  # label -> KnowledgeNode
    raw_nodes = graph_data.get("nodes", [])
    for n in raw_nodes:
        label = n.get("label", "").strip()
        if not label:
            continue
        node = KnowledgeNode(
            document_id=document_id,
            label=label,
            node_type=n.get("type", "concept"),
        )
        db.add(node)
        db.flush()
        node_map[label.lower()] = node

    # Create edges
    edge_count = 0
    for e in graph_data.get("edges", []):
        src = e.get("source", "").strip().lower()
        tgt = e.get("target", "").strip().lower()
        relation = e.get("relation", "relates_to")
        if src in node_map and tgt in node_map:
            edge = KnowledgeEdge(
                document_id=document_id,
                source_id=node_map[src].id,
                target_id=node_map[tgt].id,
                relation=relation,
            )
            db.add(edge)
            edge_count += 1

    db.commit()
    return len(node_map), edge_count


def _parse_json_response(raw: str) -> dict:
    """Extract JSON from LLM response, handling markdown code blocks."""
    # Remove markdown code fences
    raw = re.sub(r'```(?:json)?\s*', '', raw).strip().rstrip('`').strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        # Try to find JSON object in the string
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except Exception:
                pass
    return {}
