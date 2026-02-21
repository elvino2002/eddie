"""
Local embedding service using sentence-transformers all-MiniLM-L6-v2.
384-dimensional vectors. Loaded once, reused across requests.
"""
from functools import lru_cache
from typing import List
from app.core.config import get_settings

settings = get_settings()


@lru_cache(maxsize=1)
def _load_model():
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(settings.embedding_model)
    return model


def embed_texts(texts: List[str]) -> List[List[float]]:
    """Return list of 384-dim float vectors for input texts."""
    model = _load_model()
    embeddings = model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
    return embeddings.tolist()


def embed_query(text: str) -> List[float]:
    """Embed a single query string."""
    return embed_texts([text])[0]
