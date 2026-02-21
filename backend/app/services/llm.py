"""
Ollama LLM inference wrapper.
- temperature: 0.15 (hallucination killer)
- System prompt enforces source-only answering
- Returns answer + cited source chunk IDs
"""
import httpx
import json
from typing import List, Dict, Any
from app.core.config import get_settings

settings = get_settings()

SYSTEM_PROMPT = """Sen akademik bir asistansın. KESİNLİKLE yalnızca sana verilen kaynak parçalarına dayanarak cevap ver.
Kaynakların dışında hiçbir bilgi ekleme, tahmin etme veya uydurma.
Eğer cevap kaynaklarda yoksa: "Bu bilgi yüklenen belgelerde bulunamadı." de.
Her ifadeni kaynakla destekle. Cevabın sonunda kullandığın kaynakları listele."""

QUIZ_SYSTEM_PROMPT = """Sen akademik sınav hazırlayıcısısın. YALNIZCA verilen kaynak metinlere dayanarak sorular üret.
Metinde olmayan hiçbir bilgiden soru sorma. Her sorunun cevabı kaynakta açıkça yazılı olmalı."""

GRAPH_SYSTEM_PROMPT = """Metinden kavramları ve aralarındaki ilişkileri çıkar.
Sadece metinde geçen kavramları kullan. JSON formatında döndür."""


async def generate(prompt: str, context_chunks: List[Dict], system: str = SYSTEM_PROMPT) -> str:
    """Generate a response from Ollama using provided context chunks."""
    context_text = "\n\n".join(
        f"[Kaynak {i+1} | Belge: {c['doc_name']} | Sayfa: {c['page_no']}]\n{c['content']}"
        for i, c in enumerate(context_chunks)
    )

    full_prompt = f"""KAYNAKLAR:
{context_text}

SORU: {prompt}

CEVAP:"""

    payload = {
        "model": settings.ollama_model,
        "prompt": full_prompt,
        "system": system,
        "stream": False,
        "options": {
            "temperature": settings.ollama_temperature,
            "top_p": 0.9,
            "num_ctx": 4096,
        }
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            f"{settings.ollama_base_url}/api/generate",
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("response", "").strip()


async def generate_quiz(context_chunks: List[Dict], num_questions: int = 5, question_type: str = "multiple_choice") -> str:
    """Generate grounded quiz questions from context chunks."""
    context_text = "\n\n".join(
        f"[Parça {i+1} | chunk_id:{c['chunk_id']}]\n{c['content']}"
        for i, c in enumerate(context_chunks)
    )

    if question_type == "multiple_choice":
        format_instruction = """Her soru için JSON formatında döndür:
[
  {
    "question": "Soru metni?",
    "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
    "correct_answer": "A",
    "source_chunk_id": "chunk_id_buraya",
    "source_excerpt": "Cevabın alındığı metin parçası"
  }
]"""
    else:
        format_instruction = """Her soru için JSON formatında döndür:
[
  {
    "question": "Doğru/Yanlış ifade",
    "options": ["Doğru", "Yanlış"],
    "correct_answer": "Doğru",
    "source_chunk_id": "chunk_id_buraya",
    "source_excerpt": "Cevabın alındığı metin parçası"
  }
]"""

    prompt = f"""Aşağıdaki kaynak parçalarından {num_questions} adet akademik soru üret.
SADECE bu parçalardaki bilgileri kullan.

{context_text}

{format_instruction}

Sadece JSON döndür, başka açıklama ekleme:"""

    async with httpx.AsyncClient(timeout=180.0) as client:
        resp = await client.post(
            f"{settings.ollama_base_url}/api/generate",
            json={
                "model": settings.ollama_model,
                "prompt": prompt,
                "system": QUIZ_SYSTEM_PROMPT,
                "stream": False,
                "options": {"temperature": 0.1, "num_ctx": 4096},
            },
        )
        resp.raise_for_status()
        return resp.json().get("response", "[]").strip()


async def extract_graph(text: str, document_id: str) -> str:
    """Extract knowledge graph nodes and edges from text."""
    prompt = f"""Aşağıdaki metinden kavramları (nodes) ve aralarındaki ilişkileri (edges) çıkar.

METİN:
{text[:3000]}

JSON formatında döndür:
{{
  "nodes": [
    {{"label": "Kavram adı", "type": "concept|entity|topic"}}
  ],
  "edges": [
    {{"source": "Kavram1", "target": "Kavram2", "relation": "ilişki türü"}}
  ]
}}

Sadece JSON döndür:"""

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            f"{settings.ollama_base_url}/api/generate",
            json={
                "model": settings.ollama_model,
                "prompt": prompt,
                "system": GRAPH_SYSTEM_PROMPT,
                "stream": False,
                "options": {"temperature": 0.1, "num_ctx": 4096},
            },
        )
        resp.raise_for_status()
        return resp.json().get("response", "{}").strip()


async def check_ollama() -> dict:
    """Check if Ollama is reachable and model is available."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get(f"{settings.ollama_base_url}/api/tags")
            models = [m["name"] for m in resp.json().get("models", [])]
            return {"status": "ok", "models": models, "active_model": settings.ollama_model}
        except Exception as e:
            return {"status": "error", "error": str(e)}
