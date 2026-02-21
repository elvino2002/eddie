"""
/quiz endpoints: generate grounded questions + manage attempts.
"""
import json
import re
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.orm import User, Document, Chunk, QuizAttempt
from app.models.schemas import (
    QuizGenerateRequest, QuizAttemptOut, QuizSubmitRequest, QuizQuestion
)
from app.services import llm

router = APIRouter(prefix="/quiz", tags=["quiz"])


@router.post("/generate", response_model=QuizAttemptOut, status_code=201)
async def generate_quiz(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(
        Document.id == payload.document_id,
        Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    if doc.status != "ready":
        raise HTTPException(400, "Document is still processing")

    # Grab random chunks for question generation
    chunks = db.query(Chunk).filter(Chunk.document_id == payload.document_id).limit(15).all()
    context = [
        {"chunk_id": str(c.id), "content": c.content, "page_no": c.page_no}
        for c in chunks
    ]

    raw = await llm.generate_quiz(context, payload.num_questions, payload.question_type)
    questions = _parse_questions(raw)

    attempt = QuizAttempt(
        user_id=current_user.id,
        document_id=payload.document_id,
        questions=questions,
        total=len(questions),
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return QuizAttemptOut.model_validate(attempt)


@router.get("/", response_model=List[QuizAttemptOut])
def list_attempts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.desc())
        .all()
    )
    return [QuizAttemptOut.model_validate(a) for a in attempts]


@router.get("/{attempt_id}", response_model=QuizAttemptOut)
def get_attempt(
    attempt_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id,
        QuizAttempt.user_id == current_user.id,
    ).first()
    if not attempt:
        raise HTTPException(404, "Quiz attempt not found")
    return QuizAttemptOut.model_validate(attempt)


@router.post("/{attempt_id}/submit", response_model=QuizAttemptOut)
def submit_quiz(
    attempt_id: str,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id,
        QuizAttempt.user_id == current_user.id,
    ).first()
    if not attempt:
        raise HTTPException(404, "Quiz attempt not found")
    if attempt.completed:
        raise HTTPException(400, "Quiz already submitted")

    questions = attempt.questions
    score = 0
    for i, q in enumerate(questions):
        user_ans = payload.answers.get(str(i), "")
        correct = q.get("correct_answer", "")
        if user_ans.strip().upper() == correct.strip().upper():
            score += 1

    attempt.answers = payload.answers
    attempt.score = score
    attempt.completed = True
    db.commit()
    db.refresh(attempt)
    return QuizAttemptOut.model_validate(attempt)


def _parse_questions(raw: str) -> list:
    """Parse JSON array from LLM response."""
    raw = re.sub(r'```(?:json)?\s*', '', raw).strip().rstrip('`').strip()
    try:
        data = json.loads(raw)
        return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        match = re.search(r'\[.*\]', raw, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except Exception:
                pass
    return []
