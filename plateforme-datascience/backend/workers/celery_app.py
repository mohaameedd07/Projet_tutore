"""Configuration de l'application Celery (broker Redis).

En développement, `CELERY_EAGER=True` fait exécuter les tâches de manière
synchrone dans le process appelant, sans nécessiter de worker ni de Redis.
"""
from celery import Celery

from config import settings

celery_app = Celery(
    "datascience",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    # Mode synchrone pour le dev local (pas de worker/Redis requis).
    task_always_eager=settings.CELERY_EAGER,
    task_eager_propagates=True,
)

# Import des tâches pour leur enregistrement auprès de Celery.
from workers import tasks  # noqa: E402,F401
