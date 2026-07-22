"""Schémas Pydantic pour les datasets."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from models.dataset import DatasetType


class DatasetUpdate(BaseModel):
    """Champs modifiables d'un dataset (renommage, visibilité)."""

    nom: str | None = Field(default=None, min_length=1, max_length=200)
    is_public: bool | None = None


class DatasetOut(BaseModel):
    """Représentation d'un dataset renvoyée par l'API."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    nom: str
    type: DatasetType
    taille: float
    mime_type: str | None
    is_public: bool
    uploaded_at: datetime


class DatasetPreview(BaseModel):
    """Aperçu d'un dataset selon son type."""

    type: DatasetType
    # CSV : colonnes, lignes paginées, statistiques
    columns: list[str] | None = None
    rows: list[dict] | None = None
    total_rows: int | None = None
    page: int | None = None
    page_size: int | None = None
    stats: dict | None = None
    # Image / audio / vidéo : URL de streaming ou base64
    content_base64: str | None = None
    media_url: str | None = None
    width: int | None = None
    height: int | None = None
    # Dataset-dossier (images en classes) : classes + miniatures d'exemple
    classes: list[dict] | None = None
    samples: list[str] | None = None
    is_directory: bool | None = None
