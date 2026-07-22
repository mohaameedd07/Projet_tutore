"""Schémas Pydantic pour les métriques."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MetricOut(BaseModel):
    """Une ligne de métriques renvoyée par l'API."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    experiment_id: str
    epoch: int
    accuracy: float | None
    loss: float | None
    val_accuracy: float | None
    val_loss: float | None
    custom_json: dict | None
    created_at: datetime


class MetricSummary(BaseModel):
    """Résumé des métriques finales d'une expérience."""

    final_accuracy: float | None = None
    final_loss: float | None = None
    final_val_accuracy: float | None = None
    final_val_loss: float | None = None
    epochs: int = 0
    duration_seconds: float | None = None
    extra: dict | None = None
