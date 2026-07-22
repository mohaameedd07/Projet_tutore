"""Endpoints de paramètres utilisateur : clés API, préférences, GPU."""
import shutil
import subprocess

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.user import User

router = APIRouter(prefix="/api/settings", tags=["Paramètres"])


class ApiKeysUpdate(BaseModel):
    hf_api_key: str | None = None
    vectordb_api_key: str | None = None


class ApiKeysOut(BaseModel):
    hf_api_key_set: bool
    vectordb_api_key_set: bool
    hf_api_key_preview: str | None = None


def _detect_gpus() -> list[dict]:
    """Détecte les GPU disponibles via nvidia-smi (renvoie [] si absent)."""
    if not shutil.which("nvidia-smi"):
        return []
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name,memory.total,memory.free,utilization.gpu",
             "--format=csv,noheader,nounits"],
            text=True, timeout=5
        )
        gpus = []
        for i, line in enumerate(out.strip().splitlines()):
            parts = [p.strip() for p in line.split(",")]
            gpus.append({
                "index": i,
                "name": parts[0] if parts else "GPU",
                "memory_total_mb": int(parts[1]) if len(parts) > 1 else 0,
                "memory_free_mb": int(parts[2]) if len(parts) > 2 else 0,
                "utilization_pct": int(parts[3]) if len(parts) > 3 else 0,
            })
        return gpus
    except Exception:
        return []


def _allocate_gpu(gpus: list[dict]) -> int | None:
    """Alloue dynamiquement le GPU le plus disponible (mémoire libre max)."""
    if not gpus:
        return None
    return max(gpus, key=lambda g: g["memory_free_mb"])["index"]


@router.get("/api-keys", response_model=ApiKeysOut)
async def get_api_keys(current: User = Depends(get_current_user)) -> ApiKeysOut:
    """Retourne l'état des clés API (masquées)."""
    preview = None
    if current.hf_api_key:
        k = current.hf_api_key
        preview = k[:4] + "…" + k[-4:] if len(k) >= 8 else "****"
    return ApiKeysOut(
        hf_api_key_set=bool(current.hf_api_key),
        vectordb_api_key_set=bool(current.vectordb_api_key),
        hf_api_key_preview=preview,
    )


@router.patch("/api-keys")
async def update_api_keys(
    data: ApiKeysUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Enregistre les clés API de l'utilisateur."""
    if data.hf_api_key is not None:
        current.hf_api_key = data.hf_api_key or None
    if data.vectordb_api_key is not None:
        current.vectordb_api_key = data.vectordb_api_key or None
    await db.flush()
    return {"detail": "Clés mises à jour"}


@router.get("/gpu")
async def gpu_info(_: User = Depends(get_current_user)) -> dict:
    """Retourne les GPU disponibles et le GPU recommandé (allocation dynamique)."""
    gpus = _detect_gpus()
    recommended = _allocate_gpu(gpus)
    return {
        "gpus": gpus,
        "recommended": recommended,
        "cuda_available": len(gpus) > 0,
    }
