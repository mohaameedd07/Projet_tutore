"""Dépendances FastAPI partagées : authentification et contrôle des rôles."""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.user import User, UserRole
from security import decode_token

# Schéma d'authentification Bearer (JWT dans l'en-tête Authorization).
_bearer = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Récupère l'utilisateur courant à partir du token JWT (route protégée)."""
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token d'authentification manquant",
        )

    payload = decode_token(credentials.credentials)
    if payload is None or payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalide ou expiré",
        )

    user_id = payload.get("sub")
    user = await db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Utilisateur introuvable ou désactivé",
        )
    return user


async def get_current_admin(current: User = Depends(get_current_user)) -> User:
    """Vérifie que l'utilisateur courant possède le rôle administrateur."""
    if current.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux administrateurs",
        )
    return current


# Petit helper réutilisé : sélection d'un utilisateur par email.
async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    """Retourne l'utilisateur correspondant à un email, ou None."""
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()
