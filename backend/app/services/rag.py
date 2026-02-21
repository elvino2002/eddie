"""
Hybrid RAG search: semantic (pgvector cosine) + full-text (tsvector).
Returns top-k chunks with document metadata for context injection.
"""
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.services.embedder import embed_query


def hybrid_search(
    db: Session,
    query: str,
    user_id: str,
    document_ids: Optional[List[str]] = None,
    top_k: int = 7,
) -> List[dict]:
    """
    Hybrid search: blend semantic (70%) + full-text (30%).
    Returns list of chunk dicts with doc metadata.
    """
    query_embedding = embed_query(query)
    embedding_str = f"[{','.join(str(x) for x in query_embedding)}]"

    # Build optional document filter
    doc_filter = ""
    if document_ids:
        ids_str = ", ".join(f"'{d}'" for d in document_ids)
        doc_filter = f"AND d.id IN ({ids_str})"

    sql = text(f"""
        WITH semantic AS (
            SELECT
                c.id as chunk_id,
                c.document_id,
                c.content,
                c.page_no,
                c.chunk_index,
                1 - (c.embedding <=> '{embedding_str}'::vector) AS semantic_score
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.user_id = :user_id
              AND d.status = 'ready'
              {doc_filter}
            ORDER BY c.embedding <=> '{embedding_str}'::vector
            LIMIT 20
        ),
        fts AS (
            SELECT
                c.id as chunk_id,
                c.document_id,
                c.content,
                c.page_no,
                c.chunk_index,
                ts_rank(to_tsvector('english', c.content), plainto_tsquery('english', :query)) AS fts_score
            FROM chunks c
            JOIN documents d ON c.document_id = d.id
            WHERE d.user_id = :user_id
              AND d.status = 'ready'
              AND to_tsvector('english', c.content) @@ plainto_tsquery('english', :query)
              {doc_filter}
            LIMIT 20
        ),
        combined AS (
            SELECT
                COALESCE(s.chunk_id, f.chunk_id) AS chunk_id,
                COALESCE(s.document_id, f.document_id) AS document_id,
                COALESCE(s.content, f.content) AS content,
                COALESCE(s.page_no, f.page_no) AS page_no,
                COALESCE(s.chunk_index, f.chunk_index) AS chunk_index,
                COALESCE(s.semantic_score, 0) * 0.7 + COALESCE(f.fts_score, 0) * 0.3 AS score
            FROM semantic s
            FULL OUTER JOIN fts f ON s.chunk_id = f.chunk_id
        )
        SELECT
            combined.*,
            d.original_name as doc_name,
            d.id as doc_id
        FROM combined
        JOIN documents d ON combined.document_id = d.id
        ORDER BY score DESC
        LIMIT :top_k
    """)

    rows = db.execute(sql, {"user_id": user_id, "query": query, "top_k": top_k}).fetchall()

    return [
        {
            "chunk_id": str(row.chunk_id),
            "doc_id": str(row.doc_id),
            "doc_name": row.doc_name,
            "content": row.content,
            "page_no": row.page_no,
            "score": float(row.score),
        }
        for row in rows
    ]
