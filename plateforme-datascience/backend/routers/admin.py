"""Endpoints d'administration : gestion des utilisateurs, stats serveur, quotas."""
import psutil
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from database import get_db
from deps import get_current_admin
from models.dataset import Dataset
from models.experiment import Experiment
from models.model import MLModel
from models.user import User
from schemas.user import UserOut, UserUpdate
from utils.file_utils import user_disk_usage_mb

router = APIRouter(prefix="/api/admin", tags=["Administration"])


@router.get("/users", response_model=list[UserOut])
async def list_users(
    _: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)
) -> list[User]:
    """Liste tous les utilisateurs de la plateforme."""
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return list(result.scalars().all())


@router.patch("/users/{user_id}", response_model=UserOut)
async def update_user(
    user_id: str,
    data: UserUpdate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Modifie le rôle, le quota ou l'état actif d'un utilisateur."""
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    if data.role is not None:
        user.role = data.role
    if data.quota_mb is not None:
        user.quota_mb = data.quota_mb
    if data.is_active is not None:
        user.is_active = data.is_active
    await db.flush()
    await db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str, admin: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)
) -> None:
    """Supprime un utilisateur (impossible de se supprimer soi-même)."""
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Impossible de supprimer son propre compte")
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    await db.delete(user)


@router.get("/stats")
async def system_stats(
    _: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)
) -> dict:
    """Retourne les statistiques globales et le monitoring serveur (CPU/RAM/disque)."""
    users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    datasets = (await db.execute(select(func.count(Dataset.id)))).scalar() or 0
    experiments = (await db.execute(select(func.count(Experiment.id)))).scalar() or 0
    models = (await db.execute(select(func.count(MLModel.id)))).scalar() or 0

    disk = psutil.disk_usage(settings.STORAGE_PATH)
    return {
        "totals": {
            "users": users,
            "datasets": datasets,
            "experiments": experiments,
            "models": models,
        },
        "server": {
            "cpu_percent": psutil.cpu_percent(interval=0.3),
            "ram_percent": psutil.virtual_memory().percent,
            "disk_percent": disk.percent,
            "disk_free_gb": round(disk.free / (1024**3), 2),
        },
    }


@router.get("/quotas")
async def quotas(
    _: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)
) -> list[dict]:
    """Retourne l'usage disque de chaque utilisateur par rapport à son quota."""
    result = await db.execute(select(User))
    users = list(result.scalars().all())
    return [
        {
            "user_id": u.id,
            "nom": u.nom,
            "email": u.email,
            "quota_mb": u.quota_mb,
            "used_mb": user_disk_usage_mb(u.id),
        }
        for u in users
    ]
