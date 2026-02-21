from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth, ingest, chat, quiz, graph
from app.services import llm as llm_service
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="Lexis API",
    description="Öğrencilerin İşletim Sistemi — Self-hosted Academic AI",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(ingest.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(quiz.router, prefix="/api/v1")
app.include_router(graph.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"status": "ok", "project": "Lexis", "version": "1.0.0"}


@app.get("/api/v1/status")
async def status():
    ollama_status = await llm_service.check_ollama()
    return {
        "api": "ok",
        "ollama": ollama_status,
        "model": settings.ollama_model,
        "embedding_model": settings.embedding_model,
    }
