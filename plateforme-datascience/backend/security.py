"""Fonctions de sécurité : hachage des mots de passe et gestion des JWT."""
from datetime import timedelta

import bcrypt
from jose import JWTError, jwt

from config import settings
from models.common import utcnow


def _to_bytes(password: str) -> bytes:
    """Encode le mot de passe en UTF-8 et le tronque à 72 octets (limite bcrypt)."""
    return password.encode("utf-8")[:72]


def hash_password(password: str) -> str:
    """Retourne le hash bcrypt d'un mot de passe en clair."""
    return bcrypt.hashpw(_to_bytes(password), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """Vérifie qu'un mot de passe en clair correspond au hash stocké."""
    try:
        return bcrypt.checkpw(_to_bytes(plain), hashed.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def _create_token(subject: str, role: str, expires_delta: timedelta, token_type: str) -> str:
    """Crée un JWT signé avec une expiration donnée."""
    expire = utcnow() + expires_delta
    payload = {
        "sub": subject,
        "role": role,
        "type": token_type,
        "exp": expire,
        "iat": utcnow(),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(user_id: str, role: str) -> str:
    """Crée un access token (courte durée)."""
    return _create_token(
        user_id, role, timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES), "access"
    )


def create_refresh_token(user_id: str, role: str) -> str:
    """Crée un refresh token (longue durée)."""
    return _create_token(
        user_id, role, timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS), "refresh"
    )


def decode_token(token: str) -> dict | None:
    """Décode et valide un JWT. Retourne le payload ou None si invalide."""
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None
