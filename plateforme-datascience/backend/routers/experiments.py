"""Endpoints des expériences : création, exécution, logs, templates."""
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from deps import get_current_user
from models.experiment import Experiment, ExperimentStatus
from models.metric import Metric
from models.model import MLModel
from models.user import User
from schemas.experiment import ExperimentCreate, ExperimentOut, ExperimentUpdate
from utils.file_utils import STORAGE_ROOT
from utils.pdf_report import build_experiment_report
from utils.templates import TEMPLATES, get_template
from workers.tasks import run_experiment_task

router = APIRouter(prefix="/api/experiments", tags=["Expériences"])


async def _get_owned(db: AsyncSession, experiment_id: str, user: User) -> Experiment:
    """Récupère une expérience appartenant à l'utilisateur."""
    exp = await db.get(Experiment, experiment_id)
    if exp is None or exp.user_id != user.id:
        raise HTTPException(status_code=404, detail="Expérience introuvable")
    return exp


@router.get("/templates")
async def list_templates() -> dict:
    """Retourne les templates de scripts ML disponibles."""
    return {name: content for name, content in TEMPLATES.items()}


@router.post("", response_model=ExperimentOut, status_code=status.HTTP_201_CREATED)
async def create_experiment(
    data: ExperimentCreate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Experiment:
    """Crée une nouvelle expérience (script + dataset associé)."""
    script = data.script
    # Si aucun script fourni, on initialise avec un template de classification.
    if not script:
        script = get_template("classification")

    exp = Experiment(
        user_id=current.id,
        dataset_id=data.dataset_id,
        nom=data.nom,
        script=script,
    )
    db.add(exp)
    await db.flush()
    await db.refresh(exp)
    return exp


@router.get("", response_model=list[ExperimentOut])
async def list_experiments(
    current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[Experiment]:
    """Liste les expériences de l'utilisateur connecté."""
    result = await db.execute(
        select(Experiment)
        .where(Experiment.user_id == current.id)
        .order_by(Experiment.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("/{experiment_id}", response_model=ExperimentOut)
async def get_experiment(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Experiment:
    """Retourne le détail et le statut d'une expérience."""
    return await _get_owned(db, experiment_id, current)


@router.patch("/{experiment_id}", response_model=ExperimentOut)
async def update_experiment(
    experiment_id: str,
    data: ExperimentUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Experiment:
    """Met à jour le nom, le dataset ou le script d'une expérience."""
    exp = await _get_owned(db, experiment_id, current)
    if data.nom is not None:
        exp.nom = data.nom
    if data.dataset_id is not None:
        exp.dataset_id = data.dataset_id
    if data.script is not None:
        exp.script = data.script
    await db.flush()
    await db.refresh(exp)
    return exp


@router.post("/{experiment_id}/run", response_model=ExperimentOut)
async def run_experiment(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Experiment:
    """Lance l'exécution asynchrone du script (déclenche une tâche Celery)."""
    exp = await _get_owned(db, experiment_id, current)
    if exp.status == ExperimentStatus.running:
        raise HTTPException(status_code=409, detail="Expérience déjà en cours d'exécution")

    exp.status = ExperimentStatus.pending
    await db.flush()

    # Déclenchement de la tâche Celery (eager en dev = exécution immédiate).
    task = run_experiment_task.delay(exp.id)
    exp.celery_task_id = task.id
    await db.flush()
    await db.refresh(exp)
    return exp


@router.post("/{experiment_id}/stop", response_model=ExperimentOut)
async def stop_experiment(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Experiment:
    """Demande l'arrêt d'une exécution (révoque la tâche Celery)."""
    exp = await _get_owned(db, experiment_id, current)
    if exp.celery_task_id:
        from workers.celery_app import celery_app

        celery_app.control.revoke(exp.celery_task_id, terminate=True)
    exp.status = ExperimentStatus.failed
    await db.flush()
    await db.refresh(exp)
    return exp


@router.get("/{experiment_id}/logs")
async def get_logs(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    """Retourne les logs texte de l'exécution (lecture du fichier .log)."""
    exp = await _get_owned(db, experiment_id, current)
    if not exp.log_path or not Path(exp.log_path).exists():
        return {"logs": ""}
    return {"logs": Path(exp.log_path).read_text(encoding="utf-8")}


@router.get("/{experiment_id}/report")
async def export_report(
    experiment_id: str, current: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Response:
    """Génère et renvoie le rapport PDF de l'expérience (métriques, courbes, modèles)."""
    exp = await _get_owned(db, experiment_id, current)

    # Récupération des métriques (triées par epoch) et des modèles produits.
    res = await db.execute(
        select(Metric).where(Metric.experiment_id == exp.id).order_by(Metric.epoch)
    )
    metrics = list(res.scalars().all())
    res = await db.execute(select(MLModel).where(MLModel.experiment_id == exp.id))
    models = list(res.scalars().all())

    # Nom du dataset (chargé explicitement pour éviter un lazy-load async).
    dataset_name = None
    if exp.dataset_id:
        from models.dataset import Dataset

        ds = await db.get(Dataset, exp.dataset_id)
        dataset_name = ds.nom if ds else None
    pdf_bytes = build_experiment_report(exp, metrics, models, dataset_name)

    # Persistance du rapport dans storage/exports (traçabilité).
    exports = STORAGE_ROOT / "exports"
    exports.mkdir(parents=True, exist_ok=True)
    (exports / f"rapport_{exp.id}.pdf").write_bytes(pdf_bytes)

    filename = f"rapport_{exp.nom}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
