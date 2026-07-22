"""Modèle ORM : modèle ML entraîné et sauvegardé."""
import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.common import generate_uuid, utcnow


class ModelFormat(str, enum.Enum):
    """Formats de sérialisation supportés pour les modèles."""

    pkl = "pkl"
    h5 = "h5"
    pt = "pt"
    onnx = "onnx"


class MLModel(Base):
    """Modèle entraîné, sauvegardé sur disque et téléchargeable."""

    __tablename__ = "models"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), nullable=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    nom: Mapped[str] = mapped_column(String(200), nullable=False)
    format: Mapped[ModelFormat] = mapped_column(Enum(ModelFormat), nullable=False)
    chemin_fichier: Mapped[str] = mapped_column(Text, nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    taille_mb: Mapped[float] = mapped_column(Float, default=0.0)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    owner = relationship("User", back_populates="models")
    experiment = relationship("Experiment", back_populates="models")
