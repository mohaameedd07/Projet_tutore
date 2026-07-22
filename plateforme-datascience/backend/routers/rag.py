"""RAG — Retrieval Augmented Generation.

Pipeline local (sans dépendance cloud) :
  1. Upload d'un document (TXT/PDF/CSV)
  2. Découpage en chunks + vectorisation TF-IDF
  3. Requête : recherche des k chunks les plus pertinents
  4. Réponse augmentée : résumé contextuel

Conçu pour fonctionner entièrement hors-ligne (souveraineté des données).
Pour un vrai RAG LLM, brancher une clé HuggingFace sur /api/settings/api-keys.
"""
import json
import math
import re
from collections import Counter
from pathlib import Path

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.user import User
from utils.file_utils import STORAGE_ROOT

router = APIRouter(prefix="/api/rag", tags=["RAG"])

# Stockage des index vectoriels (un fichier JSON par utilisateur).
def _index_path(user_id: str) -> Path:
    p = STORAGE_ROOT / "rag" / user_id
    p.mkdir(parents=True, exist_ok=True)
    return p / "index.json"


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-zA-ZÀ-ÿ]{3,}", text.lower())


def _tfidf_score(query_tokens: list[str], chunk: str, df: dict, n_docs: int) -> float:
    tokens = _tokenize(chunk)
    if not tokens:
        return 0.0
    tf = Counter(tokens)
    total = len(tokens)
    score = 0.0
    for t in set(query_tokens):
        idf = math.log((n_docs + 1) / (df.get(t, 0) + 1)) + 1
        score += (tf.get(t, 0) / total) * idf
    return score


def _chunk_text(text: str, size: int = 300, overlap: int = 50) -> list[str]:
    words = text.split()
    chunks, i = [], 0
    while i < len(words):
        chunks.append(" ".join(words[i : i + size]))
        i += size - overlap
    return [c for c in chunks if len(c) > 30]


class RagQuery(BaseModel):
    query: str
    k: int = 4


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    current: User = Depends(get_current_user),
    _: AsyncSession = Depends(get_db),
) -> dict:
    """Upload et indexe un document texte pour le RAG."""
    name = file.filename or "doc.txt"
    ext = Path(name).suffix.lower()
    if ext not in (".txt", ".csv", ".md"):
        raise HTTPException(400, detail="Format supporté : TXT, CSV, MD (PDF en cours de développement)")

    raw = (await file.read()).decode("utf-8", errors="ignore")

    # Chargement de l'index existant.
    idx_path = _index_path(current.id)
    index = json.loads(idx_path.read_text()) if idx_path.exists() else {"docs": [], "df": {}}

    chunks = _chunk_text(raw)
    # Mise à jour du document frequency.
    df = index["df"]
    for chunk in chunks:
        for t in set(_tokenize(chunk)):
            df[t] = df.get(t, 0) + 1
    index["docs"].extend([{"source": name, "text": c} for c in chunks])
    index["df"] = df
    idx_path.write_text(json.dumps(index, ensure_ascii=False))

    return {"detail": f"{len(chunks)} chunks indexés depuis « {name} »",
            "total_chunks": len(index["docs"])}


@router.post("/query")
async def query_rag(data: RagQuery, current: User = Depends(get_current_user)) -> dict:
    """Recherche les passages les plus pertinents et retourne un contexte augmenté."""
    idx_path = _index_path(current.id)
    if not idx_path.exists() or not json.loads(idx_path.read_text()).get("docs"):
        raise HTTPException(404, detail="Aucun document indexé. Uploadez d'abord un document.")

    index = json.loads(idx_path.read_text())
    docs, df = index["docs"], index["df"]
    q_tokens = _tokenize(data.query)

    # Scoring TF-IDF.
    scored = [(d, _tfidf_score(q_tokens, d["text"], df, len(docs))) for d in docs]
    top_k = sorted(scored, key=lambda x: x[1], reverse=True)[: data.k]

    results = [{"source": d["source"], "score": round(s, 4), "excerpt": d["text"][:300]}
               for d, s in top_k if s > 0]

    # Réponse augmentée : contexte assemblé.
    context = "\n\n---\n\n".join(r["excerpt"] for r in results) if results else "Aucun passage pertinent."
    note = ("💡 Pour une génération de réponse LLM, configurez votre clé HuggingFace "
            "dans Paramètres → Clés API.")
    return {"query": data.query, "results": results, "context": context,
            "total_indexed": len(docs), "note": note}


@router.delete("/index")
async def clear_index(current: User = Depends(get_current_user)) -> dict:
    """Vide l'index RAG de l'utilisateur."""
    idx_path = _index_path(current.id)
    if idx_path.exists():
        idx_path.write_text(json.dumps({"docs": [], "df": {}}))
    return {"detail": "Index vidé"}


@router.get("/status")
async def rag_status(current: User = Depends(get_current_user)) -> dict:
    """Retourne l'état de l'index RAG."""
    idx_path = _index_path(current.id)
    if not idx_path.exists():
        return {"indexed": 0, "sources": []}
    index = json.loads(idx_path.read_text())
    docs = index.get("docs", [])
    sources = list({d["source"] for d in docs})
    return {"indexed": len(docs), "sources": sources}
