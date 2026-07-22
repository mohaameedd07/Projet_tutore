"""Schémas Pydantic pour les expériences."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from models.experiment import ExperimentStatus


class ExperimentCreate(BaseModel):
    """Données pour créer une expérience."""

    nom: str = Field(..., min_length=1, max_length=200)
    dataset_id: str | None = None
    script: str = ""


class ExperimentUpdate(BaseModel):
    """Champs modifiables d'une expérience."""

    nom: str | None = Field(default=None, min_length=1, max_length=200)
    dataset_id: str | None = None
    script: str | None = None


class ExperimentOut(BaseModel):
    """Représentation d'une expérience renvoyée par l'API."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    dataset_id: str | None
    nom: str
    script: str
    status: ExperimentStatus
    celery_task_id: str | None
    created_at: datetime
    updated_at: datetime
