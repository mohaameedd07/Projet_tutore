"""Endpoints des métriques : liste complète et résumé d'une expérience."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.experiment import Experiment
from models.metric import Metric
from models.user import User
from schemas.metric import MetricOut, MetricSummary

router = APIRouter(prefix="/api/metrics", tags=["Métriques"])


async def _check_access(db: AsyncSession, experiment_id: str, user: User) -> Experiment:
    """Vérifie que l'utilisateur a accès à l'expérience."""
    exp = await db.get(Experiment, experiment_id)
    if exp is None or exp.user_id != user.id:
        raise HTTPException(status_code=404, detail="Expérience introuvable")
    return exp


@router.get("/{experiment_id}", response_model=list[MetricOut])
async def get_metrics(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[Metric]:
    """Retourne toutes les métriques (epoch par epoch) d'une expérience."""
    await _check_access(db, experiment_id, current)
    result = await db.execute(
        select(Metric).where(Metric.experiment_id == experiment_id).order_by(Metric.epoch)
    )
    return list(result.scalars().all())


@router.get("/{experiment_id}/summary", response_model=MetricSummary)
async def get_summary(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> MetricSummary:
    """Retourne un résumé des métriques finales (accuracy, loss, nb d'epochs)."""
    await _check_access(db, experiment_id, current)
    result = await db.execute(
        select(Metric).where(Metric.experiment_id == experiment_id).order_by(Metric.epoch)
    )
    rows = list(result.scalars().all())
    if not rows:
        return MetricSummary()
    last = rows[-1]
    return MetricSummary(
        final_accuracy=last.accuracy,
        final_loss=last.loss,
        final_val_accuracy=last.val_accuracy,
        final_val_loss=last.val_loss,
        epochs=len(rows),
        extra=last.custom_json,
    )
