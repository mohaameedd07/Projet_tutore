"""Modèle ORM : notebook (cellules au format nbformat)."""
from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.common import generate_uuid, utcnow


class Notebook(Base):
    """Notebook Jupyter-like associé à un utilisateur."""

    __tablename__ = "notebooks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    nom: Mapped[str] = mapped_column(String(200), nullable=False)
    kernel_id: Mapped[str] = mapped_column(String(100), nullable=True)  # ID container Docker
    contenu: Mapped[dict] = mapped_column(JSON, nullable=True)  # cellules nbformat
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )
