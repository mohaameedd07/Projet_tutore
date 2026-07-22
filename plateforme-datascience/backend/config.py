"""Configuration centrale de l'application (settings Pydantic).

Toutes les variables sont surchargeables via des variables d'environnement
ou un fichier .env. Des valeurs par défaut adaptées au développement local
(SQLite + Celery synchrone) sont fournies pour permettre un démarrage immédiat.
"""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Racine du backend (dossier contenant ce fichier)
BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    """Paramètres de l'application chargés depuis l'environnement."""

    # --- Application ---
    APP_NAME: str = "Plateforme Data Science"
    DEBUG: bool = True

    # --- Base de données ---
    # En production : postgresql+asyncpg://user:pass@db:5432/datascience
    # Par défaut : SQLite local pour un démarrage sans dépendance externe.
    DATABASE_URL: str = f"sqlite+aiosqlite:///{(BASE_DIR.parent / 'storage' / 'app.db').as_posix()}"

    # --- Sécurité / JWT ---
    SECRET_KEY: str = "changeme_very_long_secret_dev_only"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # --- Stockage fichiers ---
    STORAGE_PATH: str = str(BASE_DIR.parent / "storage")
    MAX_UPLOAD_MB: int = 500  # taille max d'un upload (configurable par l'admin)

    # --- Redis / Celery ---
    REDIS_URL: str = "redis://localhost:6379/0"
    # Si True, les tâches Celery s'exécutent en synchrone dans le process courant
    # (pratique pour le développement sans worker/Redis).
    CELERY_EAGER: bool = True

    # Si True, les scripts s'exécutent dans un container Docker isolé (production).
    # Si False (défaut dev), exécution via un sous-processus Python local.
    USE_DOCKER_SANDBOX: bool = False

    # --- CORS ---
    FRONTEND_ORIGIN: str = "http://localhost:3000"

    # --- Compte admin initial ---
    ADMIN_EMAIL: str = "admin@espp.local"
    ADMIN_PASSWORD: str = "admin123"
    ADMIN_NOM: str = "Mohamed Aly"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        """Liste des origines autorisées pour le CORS."""
        return [self.FRONTEND_ORIGIN, "http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    """Retourne une instance unique (cachée) des settings."""
    return Settings()


settings = get_settings()
