"""Schémas Pydantic pour les notebooks (cellules type nbformat simplifié)."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class Cell(BaseModel):
    """Une cellule de notebook (code ou markdown)."""

    id: str | None = None
    type: str = Field(default="code", pattern="^(code|markdown)$")
    source: str = ""
    # Sortie d'exécution de la dernière exécution (cellules de code uniquement).
    output: str | None = None
    error: bool | None = None


class NotebookCreate(BaseModel):
    """Données pour créer un notebook."""

    nom: str = Field(..., min_length=1, max_length=200)
    contenu: list[Cell] = Field(default_factory=list)


class NotebookUpdate(BaseModel):
    """Champs modifiables d'un notebook."""

    nom: str | None = Field(default=None, min_length=1, max_length=200)
    contenu: list[Cell] | None = None


class NotebookRun(BaseModel):
    """Requête d'exécution d'un notebook (dataset optionnel à injecter)."""

    dataset_id: str | None = None


class NotebookOut(BaseModel):
    """Représentation d'un notebook renvoyée par l'API."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    nom: str
    contenu: list[Cell] | None
    created_at: datetime
    updated_at: datetime
