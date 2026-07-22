"""Utilitaires partagés par les modèles ORM."""
import uuid
from datetime import datetime, timezone


def generate_uuid() -> str:
    """Génère un identifiant UUID4 sous forme de chaîne (portable SQLite/Postgres)."""
    return str(uuid.uuid4())


def utcnow() -> datetime:
    """Retourne l'heure courante en UTC (timezone-aware)."""
    return datetime.now(timezone.utc)
