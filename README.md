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

---

## Development Setup

The **backend (AI + DB) runs on the remote server** — you only run the frontend locally.

### 1. Clone & install

```bash
git clone <repo-url>
cd eddie
bun install          # or: npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# .env.local is gitignored — safe to put real values
```

`.env.local` içeriği:
```
NEXT_PUBLIC_API_URL=http://162.55.176.72
```

### 3. Run locally

```bash
bun run dev          # http://localhost:3002
```

Frontend local'de çalışır, AI ve DB istekleri sunucuya gider.

### 4. Deploy (production)

Domain açıldığında `.env.local`'i güncelle:
```
NEXT_PUBLIC_API_URL=https://eddies.ninja
```
Sonra sunucuda:
```bash
bun run build
systemctl restart eddie-frontend
```

---

## Server Architecture

```
http://162.55.176.72  (veya domain)
        │
       Nginx :80/:443
        ├── /api/v1/*  →  FastAPI :8000 (lokal, kapalı)
        │                  └── Ollama :11434 (llama3.2:3b)
        │                  └── PostgreSQL :5432 (pgvector)
        └── /*         →  Next.js :3002
```

Tüm data sunucuda kalır. Harici API yok.

## Environment Variables

**Frontend** (`.env.local` — gitignored):
```
NEXT_PUBLIC_API_URL=http://162.55.176.72   # veya domain
```

**Backend** (`/root/projects/lexis/backend/.env` — sunucuda):
```
DATABASE_URL=postgresql://...
SECRET_KEY=...
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
```

