"""
Document parser: PDF, DOCX, TXT → list of (page_no, text) chunks.
Chunk size: ~512 tokens (~2000 chars), overlap: ~100 chars.
"""
import os
import re
from pathlib import Path
from typing import List, Tuple


CHUNK_SIZE = 2000   # characters ≈ 512 tokens
CHUNK_OVERLAP = 200


def _split_text(text: str, page_no: int = 0) -> List[dict]:
    """Split a block of text into overlapping chunks."""
    text = re.sub(r'\s+', ' ', text).strip()
    chunks = []
    start = 0
    idx = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        chunk = text[start:end]
        if chunk.strip():
            chunks.append({
                "content": chunk.strip(),
                "page_no": page_no,
                "chunk_index": idx,
            })
            idx += 1
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks


def parse_pdf(file_path: str) -> Tuple[List[dict], int]:
    """Parse PDF, return (chunks, page_count)."""
    from pypdf import PdfReader
    reader = PdfReader(file_path)
    page_count = len(reader.pages)
    chunks = []
    for page_no, page in enumerate(reader.pages, 1):
        text = page.extract_text() or ""
        chunks.extend(_split_text(text, page_no))
    return chunks, page_count


def parse_docx(file_path: str) -> Tuple[List[dict], int]:
    """Parse DOCX, return (chunks, estimated_page_count)."""
    from docx import Document
    doc = Document(file_path)
    full_text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    # Estimate pages: ~300 words/page
    word_count = len(full_text.split())
    estimated_pages = max(1, word_count // 300)
    chunks = _split_text(full_text, page_no=0)
    return chunks, estimated_pages


def parse_txt(file_path: str) -> Tuple[List[dict], int]:
    """Parse plain text file."""
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()
    estimated_pages = max(1, len(text.split()) // 300)
    chunks = _split_text(text, page_no=0)
    return chunks, estimated_pages


def parse_document(file_path: str, file_type: str) -> Tuple[List[dict], int]:
    """Dispatch to correct parser based on file type."""
    file_type = file_type.lower().lstrip(".")
    if file_type == "pdf":
        return parse_pdf(file_path)
    elif file_type in ("docx", "doc"):
        return parse_docx(file_path)
    elif file_type in ("txt", "md", "text"):
        return parse_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")
