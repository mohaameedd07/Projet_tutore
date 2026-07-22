"""Tâches asynchrones Celery : exécution des scripts ML.

Le déroulé d'une exécution :
  1. status -> running
  2. écriture du script dans un fichier temporaire de travail
  3. exécution (Docker isolé ou sous-processus), logs streamés vers un .log
  4. parsing de metrics.json -> table `metrics`
  5. copie du modèle produit vers storage/models (avec versioning)
  6. status -> success / failed
"""
import json
import time
from datetime import datetime, timezone
from pathlib import Path

from config import settings
from models.experiment import Experiment, ExperimentStatus
from models.metric import Metric
from models.model import MLModel, ModelFormat
from utils.docker_utils import execute_script
from utils.file_utils import (
    bytes_to_mb,
    dataset_dir,
    logs_dir,
    models_dir,
)
from workers.celery_app import celery_app
from workers.sync_db import SyncSessionLocal

# Correspondance extension de fichier -> format de modèle.
_FORMAT_BY_EXT = {".pkl": ModelFormat.pkl, ".h5": ModelFormat.h5, ".pt": ModelFormat.pt,
                  ".onnx": ModelFormat.onnx}


def _append_log(log_file: Path, line: str) -> None:
    """Ajoute une ligne au fichier de log de l'exécution."""
    with open(log_file, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def _save_metrics(db, experiment_id: str, metrics_data: list[dict]) -> None:
    """Sauvegarde les métriques produites par le script dans la base."""
    for row in metrics_data:
        db.add(
            Metric(
                experiment_id=experiment_id,
                epoch=row.get("epoch", 0),
                accuracy=row.get("accuracy"),
                loss=row.get("loss"),
                val_accuracy=row.get("val_accuracy"),
                val_loss=row.get("val_loss"),
                custom_json=row.get("custom_json"),
            )
        )
    db.commit()


def _register_model(db, experiment: Experiment, output_dir: Path) -> None:
    """Enregistre le(s) modèle(s) produit(s) avec gestion du versioning."""
    for f in output_dir.iterdir():
        ext = f.suffix.lower()
        if ext not in _FORMAT_BY_EXT or not f.is_file():
            continue

        # Destination finale dans storage/models/{user_id}/
        dest_dir = models_dir(experiment.user_id)
        base_name = f"{experiment.nom}{ext}"

        # Versioning : compte les modèles existants du même nom.
        existing = (
            db.query(MLModel)
            .filter(MLModel.user_id == experiment.user_id, MLModel.nom == experiment.nom)
            .count()
        )
        version = existing + 1
        dest = dest_dir / f"{experiment.nom}_v{version}{ext}"
        dest.write_bytes(f.read_bytes())

        db.add(
            MLModel(
                experiment_id=experiment.id,
                user_id=experiment.user_id,
                nom=experiment.nom,
                format=_FORMAT_BY_EXT[ext],
                chemin_fichier=str(dest),
                version=version,
                taille_mb=bytes_to_mb(dest.stat().st_size),
            )
        )
    db.commit()


@celery_app.task(name="run_experiment")
def run_experiment_task(experiment_id: str) -> dict:
    """Tâche Celery principale : exécute le script d'une expérience."""
    db = SyncSessionLocal()
    start = time.time()
    try:
        experiment = db.get(Experiment, experiment_id)
        if experiment is None:
            return {"status": "error", "detail": "Expérience introuvable"}

        # 1. Préparation des répertoires de travail et de sortie.
        work_dir = dataset_dir(experiment.user_id, experiment.id) / "_run"
        work_dir.mkdir(parents=True, exist_ok=True)
        output_dir = work_dir / "output"
        output_dir.mkdir(parents=True, exist_ok=True)

        log_file = logs_dir() / f"{experiment.id}.log"
        metrics_file = output_dir / "metrics.json"

        # 2. Écriture du script.
        script_path = work_dir / "script.py"
        script_path.write_text(experiment.script or "", encoding="utf-8")

        # Chemin du dataset (le fichier unique du dossier dataset).
        dataset_path = None
        if experiment.dataset and experiment.dataset.chemin:
            dataset_path = Path(experiment.dataset.chemin)

        # 3. Passage en RUNNING.
        experiment.status = ExperimentStatus.running
        experiment.log_path = str(log_file)
        db.commit()

        _append_log(log_file, f"=== Démarrage de l'expérience {experiment.nom} ===")

        exit_code = 0
        # 4. Exécution + streaming des logs.
        for line in execute_script(script_path, dataset_path, output_dir, metrics_file):
            if line.startswith("__EXIT_CODE__="):
                exit_code = int(line.split("=", 1)[1])
                continue
            _append_log(log_file, line)

        # 5. Récupération des métriques.
        if metrics_file.exists():
            try:
                metrics_data = json.loads(metrics_file.read_text(encoding="utf-8"))
                _save_metrics(db, experiment.id, metrics_data)
            except json.JSONDecodeError:
                _append_log(log_file, "[avertissement] metrics.json illisible")

        # 6. Statut final + enregistrement du modèle.
        if exit_code == 0:
            _register_model(db, experiment, output_dir)
            experiment.status = ExperimentStatus.success
            _append_log(log_file, "=== Exécution terminée avec succès ===")
        else:
            experiment.status = ExperimentStatus.failed
            _append_log(log_file, f"=== Échec (code {exit_code}) ===")
        db.commit()

        return {
            "status": experiment.status.value,
            "duration": round(time.time() - start, 2),
        }
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        exp = db.get(Experiment, experiment_id)
        if exp:
            exp.status = ExperimentStatus.failed
            db.commit()
        return {"status": "failed", "detail": str(exc)}
    finally:
        db.close()
