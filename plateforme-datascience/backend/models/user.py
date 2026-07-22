"""Modèle ORM : utilisateur de la plateforme."""
import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.common import generate_uuid, utcnow


class UserRole(str, enum.Enum):
    etudiant = "etudiant"
    admin = "admin"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    nom: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False, index=True)
    password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.etudiant, nullable=False)
    quota_mb: Mapped[int] = mapped_column(Integer, default=5000, nullable=False)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    # Clés API externes (stockées chiffrées en prod, en clair en dev).
    hf_api_key: Mapped[str] = mapped_column(Text, nullable=True)          # HuggingFace
    vectordb_api_key: Mapped[str] = mapped_column(Text, nullable=True)    # Base vectorielle

    datasets = relationship("Dataset", back_populates="owner", cascade="all, delete-orphan")
    experiments = relationship("Experiment", back_populates="owner", cascade="all, delete-orphan")
    models = relationship("MLModel", back_populates="owner", cascade="all, delete-orphan")
