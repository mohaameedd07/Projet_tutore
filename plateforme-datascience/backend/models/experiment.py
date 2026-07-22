"""Modèle ORM : expérience (script ML exécuté sur un dataset)."""
import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.common import generate_uuid, utcnow


class ExperimentStatus(str, enum.Enum):
    """États possibles d'une expérience au cours de son cycle de vie."""

    pending = "pending"
    running = "running"
    success = "success"
    failed = "failed"


class Experiment(Base):
    """Une expérience associe un script Python à un dataset et un statut d'exécution."""

    __tablename__ = "experiments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    dataset_id: Mapped[str] = mapped_column(ForeignKey("datasets.id"), nullable=True)
    nom: Mapped[str] = mapped_column(String(200), nullable=False)
    script: Mapped[str] = mapped_column(Text, default="")  # contenu Python
    status: Mapped[ExperimentStatus] = mapped_column(
        Enum(ExperimentStatus), default=ExperimentStatus.pending, nullable=False
    )
    celery_task_id: Mapped[str] = mapped_column(String(255), nullable=True)
    log_path: Mapped[str] = mapped_column(Text, nullable=True)  # fichier .log sur disque
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )

    owner = relationship("User", back_populates="experiments")
    dataset = relationship("Dataset", back_populates="experiments")
    metrics = relationship("Metric", back_populates="experiment", cascade="all, delete-orphan")
    models = relationship("MLModel", back_populates="experiment", cascade="all, delete-orphan")
