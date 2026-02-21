from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr
import uuid


# ─── Auth ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    username: str
    created_at: datetime

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─── Document ────────────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: uuid.UUID
    filename: str
    original_name: str
    file_type: Optional[str]
    page_count: int
    chunk_count: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Chunk ───────────────────────────────────────────────────────────────────

class ChunkOut(BaseModel):
    id: uuid.UUID
    document_id: uuid.UUID
    content: str
    page_no: int
    chunk_index: int

    class Config:
        from_attributes = True


# ─── Chat ────────────────────────────────────────────────────────────────────

class Source(BaseModel):
    doc_id: str
    document_name: str
    page_no: int
    chunk_id: str
    excerpt: str


class ChatRequest(BaseModel):
    message: str
    document_ids: Optional[List[str]] = None  # filter by docs; None = all


class ChatResponse(BaseModel):
    answer: str
    sources: List[Source]
    model: str


# ─── Quiz ────────────────────────────────────────────────────────────────────

class QuizGenerateRequest(BaseModel):
    document_id: str
    num_questions: int = 5
    question_type: str = "multiple_choice"  # multiple_choice | true_false


class QuizQuestion(BaseModel):
    question: str
    options: Optional[List[str]] = None
    correct_answer: str
    source_chunk_id: str
    source_excerpt: str


class QuizAttemptOut(BaseModel):
    id: uuid.UUID
    document_id: Optional[uuid.UUID]
    questions: List[Any]
    score: int
    total: int
    completed: bool
    created_at: datetime

    class Config:
        from_attributes = True


class QuizSubmitRequest(BaseModel):
    answers: dict  # {question_index: answer}


# ─── Graph ───────────────────────────────────────────────────────────────────

class GraphNode(BaseModel):
    id: str
    label: str
    node_type: str


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relation: str


class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    document_id: str
