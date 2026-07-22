"""Modèle ORM : dataset multimodal (CSV, image, audio, vidéo, texte)."""
import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.common import generate_uuid, utcnow


class DatasetType(str, enum.Enum):
    """Types de datasets supportés par la plateforme."""

    csv = "csv"
    image = "image"
    audio = "audio"
    video = "video"
    texte = "texte"


class Dataset(Base):
    """Métadonnées d'un dataset uploadé par un utilisateur."""

    __tablename__ = "datasets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    nom: Mapped[str] = mapped_column(String(200), nullable=False)
    type: Mapped[DatasetType] = mapped_column(Enum(DatasetType), nullable=False)
    taille: Mapped[float] = mapped_column(Float, default=0.0)  # en MB
    chemin: Mapped[str] = mapped_column(Text, nullable=False)  # chemin physique serveur
    mime_type: Mapped[str] = mapped_column(String(100), nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    owner = relationship("User", back_populates="datasets")
    experiments = relationship("Experiment", back_populates="dataset")
