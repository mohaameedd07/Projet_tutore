"""Modèle ORM : métrique d'entraînement (epoch par epoch)."""
from datetime import datetime

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.common import generate_uuid, utcnow


class Metric(Base):
    """Une ligne de métriques pour une epoch donnée d'une expérience."""

    __tablename__ = "metrics"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    experiment_id: Mapped[str] = mapped_column(
        ForeignKey("experiments.id"), nullable=False, index=True
    )
    epoch: Mapped[int] = mapped_column(Integer, default=0)
    accuracy: Mapped[float] = mapped_column(Float, nullable=True)
    loss: Mapped[float] = mapped_column(Float, nullable=True)
    val_accuracy: Mapped[float] = mapped_column(Float, nullable=True)
    val_loss: Mapped[float] = mapped_column(Float, nullable=True)
    # Métriques personnalisées (precision, recall, matrice de confusion, etc.)
    custom_json: Mapped[dict] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    experiment = relationship("Experiment", back_populates="metrics")
