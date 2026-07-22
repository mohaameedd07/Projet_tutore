"""Point d'entrée de l'API FastAPI de la plateforme Data Science.

Au démarrage : initialise la base, crée les répertoires de stockage et
provisionne un compte administrateur par défaut.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from config import settings
from database import AsyncSessionLocal, init_db
from deps import get_user_by_email
from models.user import User, UserRole
from ratelimit import limiter
from routers import admin, auth, datasets, experiments, metrics, models, notebooks, rag, settings, system, ws
from security import hash_password
from utils.file_utils import ensure_storage_dirs


async def _create_default_admin() -> None:
    """Crée le compte administrateur par défaut s'il n'existe pas encore."""
    async with AsyncSessionLocal() as db:
        existing = await get_user_by_email(db, settings.ADMIN_EMAIL)
        if existing is None:
            db.add(
                User(
                    nom=settings.ADMIN_NOM,
                    email=settings.ADMIN_EMAIL,
                    password=hash_password(settings.ADMIN_PASSWORD),
                    role=UserRole.admin,
                    quota_mb=100000,
                )
            )
            await db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Cycle de vie de l'application (startup / shutdown)."""
    ensure_storage_dirs()
    await init_db()
    await _create_default_admin()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="API de la plateforme collaborative de Data Science (inspirée de Kaggle).",
    version="1.0.0",
    lifespan=lifespan,
)

# Rate limiting (slowapi) : protège notamment l'authentification.
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS : n'autorise que l'origine du frontend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Enregistrement des routers.
app.include_router(auth.router)
app.include_router(datasets.router)
app.include_router(experiments.router)
app.include_router(models.router)
app.include_router(metrics.router)
app.include_router(notebooks.router)
app.include_router(system.router)
app.include_router(settings.router)
app.include_router(rag.router)
app.include_router(admin.router)
app.include_router(ws.router)


@app.get("/api/health", tags=["Système"])
async def health() -> dict:
    """Vérifie que l'API est opérationnelle."""
    return {"status": "ok", "app": settings.APP_NAME}


@app.exception_handler(404)
async def not_found_handler(_: Request, __) -> JSONResponse:
    """Réponse JSON générique pour les routes introuvables."""
    return JSONResponse(status_code=404, content={"detail": "Ressource introuvable"})
