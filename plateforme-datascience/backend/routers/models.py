"""Endpoints des modèles : listing, téléchargement, comparaison, suppression."""
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.metric import Metric
from models.model import MLModel
from models.user import User
from schemas.model import ModelOut, ModelUpdate

router = APIRouter(prefix="/api/models", tags=["Modèles"])


@router.get("", response_model=list[ModelOut])
async def list_models(
    current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[MLModel]:
    """Liste les modèles de l'utilisateur et les modèles publics."""
    result = await db.execute(
        select(MLModel)
        .where(or_(MLModel.user_id == current.id, MLModel.is_public.is_(True)))
        .order_by(MLModel.created_at.desc())
    )
    return list(result.scalars().all())


async def _get_accessible(db: AsyncSession, model_id: str, user: User) -> MLModel:
    """Récupère un modèle accessible par l'utilisateur (sien ou public)."""
    model = await db.get(MLModel, model_id)
    if model is None:
        raise HTTPException(status_code=404, detail="Modèle introuvable")
    if model.user_id != user.id and not model.is_public:
        raise HTTPException(status_code=403, detail="Accès refusé")
    return model


@router.get("/{model_id}", response_model=ModelOut)
async def get_model(
    model_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> MLModel:
    """Retourne le détail d'un modèle."""
    return await _get_accessible(db, model_id, current)


@router.get("/{model_id}/download")
async def download_model(
    model_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> FileResponse:
    """Télécharge le fichier d'un modèle (.pkl / .h5 / .pt)."""
    model = await _get_accessible(db, model_id, current)
    path = Path(model.chemin_fichier)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fichier du modèle introuvable")
    filename = f"{model.nom}_v{model.version}.{model.format.value}"
    return FileResponse(path, media_type="application/octet-stream", filename=filename)


@router.get("/{model_id}/compare")
async def compare_model(
    model_id: str,
    other_id: str,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Compare deux modèles via les métriques finales de leurs expériences."""
    m1 = await _get_accessible(db, model_id, current)
    m2 = await _get_accessible(db, other_id, current)

    async def _final_metrics(experiment_id: str | None) -> dict:
        if not experiment_id:
            return {}
        res = await db.execute(
            select(Metric).where(Metric.experiment_id == experiment_id).order_by(Metric.epoch.desc())
        )
        last = res.scalars().first()
        if last is None:
            return {}
        return {
            "accuracy": last.accuracy,
            "loss": last.loss,
            "custom": last.custom_json,
        }

    return {
        "model_a": {"id": m1.id, "nom": m1.nom, "version": m1.version,
                    "metrics": await _final_metrics(m1.experiment_id)},
        "model_b": {"id": m2.id, "nom": m2.nom, "version": m2.version,
                    "metrics": await _final_metrics(m2.experiment_id)},
    }


@router.patch("/{model_id}", response_model=ModelOut)
async def update_model(
    model_id: str,
    data: ModelUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MLModel:
    """Renomme un modèle ou modifie sa visibilité."""
    model = await db.get(MLModel, model_id)
    if model is None or model.user_id != current.id:
        raise HTTPException(status_code=404, detail="Modèle introuvable")
    if data.nom is not None:
        model.nom = data.nom
    if data.is_public is not None:
        model.is_public = data.is_public
    await db.flush()
    await db.refresh(model)
    return model


@router.delete("/{model_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_model(
    model_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> None:
    """Supprime un modèle (enregistrement + fichier)."""
    model = await db.get(MLModel, model_id)
    if model is None or model.user_id != current.id:
        raise HTTPException(status_code=404, detail="Modèle introuvable")
    Path(model.chemin_fichier).unlink(missing_ok=True)
    await db.delete(model)
