# Eddie 🎓

Self-hosted academic AI assistant — zero subscriptions, zero hallucinations, zero data leakage.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 15 + shadcn/ui |
| Backend | FastAPI (Python 3.12) |
| LLM | Ollama · llama3.2:3b (temperature 0.15) |
| Database | PostgreSQL 16 + pgvector |
| Embeddings | sentence-transformers/all-MiniLM-L6-v2 |

## Features

- 💬 **Chat** — RAG-powered chat against your own documents with source citations
- 📁 **Documents** — Upload PDF / DOCX / TXT, auto-chunked & embedded locally
- 🧠 **Quiz** — AI generates grounded multiple-choice questions from your notes
- 🕸️ **Knowledge Graph** — D3.js force graph of concepts extracted from documents

## Design

Swiss Typography × Web3 Glassmorphism  
Black (`#09090b`) background · Neon green (`#00FF41`) accent · Inter font

## Setup

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in DB credentials & JWT secret
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Frontend

```bash
# install deps
bun install          # or: npm install

# development
bun run dev          # http://localhost:3002

# production
bun run build
bun run start
```

### Requirements

- PostgreSQL 16 with pgvector extension
- Ollama running locally (`ollama pull llama3.2:3b`)
- Node.js 18+ / Bun 1.x

## Environment Variables

**Backend** (`backend/.env`):
```
DATABASE_URL=postgresql://user:pass@localhost/lexis_db
SECRET_KEY=your-jwt-secret
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
```

**Frontend** (`.env.local`):
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Architecture

```
User → Next.js UI (3002)
          ↓ REST
       FastAPI (8000)
          ↓ pgvector hybrid search
       PostgreSQL
          ↓ RAG context
       Ollama (11434) → llama3.2:3b
```

All data stays on your VPS. No external APIs required (Ollama runs locally).
