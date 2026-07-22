"""Schémas Pydantic pour les utilisateurs et l'authentification."""
import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from models.user import UserRole

# Validation email permissive : accepte les domaines intranet (.local, etc.).
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_email(value: str) -> str:
    """Valide le format d'un email sans rejeter les domaines intranet."""
    if not _EMAIL_RE.match(value):
        raise ValueError("Adresse email invalide")
    return value.lower()


class UserBase(BaseModel):
    """Champs communs d'un utilisateur."""

    nom: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=150)

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return _validate_email(v)


class UserCreate(UserBase):
    """Données requises pour l'inscription."""

    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    """Données requises pour la connexion."""

    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return _validate_email(v)


class UserUpdate(BaseModel):
    """Champs modifiables par un administrateur."""

    role: UserRole | None = None
    quota_mb: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class UserOut(UserBase):
    """Représentation d'un utilisateur renvoyée par l'API (sans mot de passe)."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    role: UserRole
    quota_mb: int
    is_active: bool
    created_at: datetime


class Token(BaseModel):
    """Réponse renvoyée après une authentification réussie."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenRefresh(BaseModel):
    """Corps de la requête de rafraîchissement de token."""

    refresh_token: str
