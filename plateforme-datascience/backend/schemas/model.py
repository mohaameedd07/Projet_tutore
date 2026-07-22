"""Schémas Pydantic pour les modèles ML."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from models.model import ModelFormat


class ModelUpdate(BaseModel):
    """Champs modifiables d'un modèle (renommage, visibilité)."""

    nom: str | None = Field(default=None, min_length=1, max_length=200)
    is_public: bool | None = None


class ModelOut(BaseModel):
    """Représentation d'un modèle renvoyée par l'API."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    experiment_id: str | None
    user_id: str
    nom: str
    format: ModelFormat
    version: int
    taille_mb: float
    is_public: bool
    created_at: datetime
