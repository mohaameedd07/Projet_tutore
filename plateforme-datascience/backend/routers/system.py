"""Endpoints système : ressources serveur et état de l'infrastructure.

Accessibles à tout utilisateur authentifié (pour alimenter le tableau de bord).
"""
import psutil
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from database import get_db
from deps import get_current_user
from models.experiment import Experiment, ExperimentStatus
from models.user import User

router = APIRouter(prefix="/api/system", tags=["Système"])


def _redis_ok() -> bool:
    """Teste la connexion à Redis (broker Celery)."""
    try:
        import redis

        client = redis.from_url(settings.REDIS_URL, socket_connect_timeout=0.5)
        return bool(client.ping())
    except Exception:
        return False


@router.get("/info")
async def system_info(
    _: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    """Retourne les ressources serveur (CPU/RAM/disque) et l'état des services."""
    vm = psutil.virtual_memory()
    disk = psutil.disk_usage(settings.STORAGE_PATH)

    running = (
        await db.execute(
            select(func.count(Experiment.id)).where(
                Experiment.status == ExperimentStatus.running
            )
        )
    ).scalar() or 0
    pending = (
        await db.execute(
            select(func.count(Experiment.id)).where(
                Experiment.status == ExperimentStatus.pending
            )
        )
    ).scalar() or 0

    redis_ok = _redis_ok()
    return {
        "cpu_percent": psutil.cpu_percent(interval=0.2),
        "cpu_count": psutil.cpu_count(),
        "ram_percent": vm.percent,
        "ram_used_gb": round(vm.used / (1024**3), 1),
        "ram_total_gb": round(vm.total / (1024**3), 1),
        "disk_percent": disk.percent,
        "disk_used_gb": round(disk.used / (1024**3), 1),
        "disk_total_gb": round(disk.total / (1024**3), 1),
        "tasks_running": running,
        "tasks_pending": pending,
        "services": {
            "database": True,  # on répond, donc la base est joignable
            "redis": redis_ok,
            "celery": redis_ok,  # le worker dépend de Redis
        },
    }
