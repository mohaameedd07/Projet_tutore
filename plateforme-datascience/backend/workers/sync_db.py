"""Session SQLAlchemy synchrone pour les tâches Celery.

Les workers Celery n'étant pas asynchrones, on dérive une URL synchrone à
partir de l'URL asynchrone configurée (aiosqlite -> sqlite, asyncpg -> psycopg).
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from config import settings


def _sync_url(async_url: str) -> str:
    """Convertit une URL de base async en URL synchrone équivalente."""
    return (
        async_url.replace("+aiosqlite", "")
        .replace("+asyncpg", "+psycopg2")
    )


sync_engine = create_engine(_sync_url(settings.DATABASE_URL), future=True)
SyncSessionLocal = sessionmaker(bind=sync_engine, expire_on_commit=False, future=True)
