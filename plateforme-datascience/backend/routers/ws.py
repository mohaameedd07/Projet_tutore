"""WebSocket : diffusion des logs d'exécution en temps réel.

Le client se connecte à /ws/experiments/{id}/logs?token=<access_token>.
Le serveur "tail" le fichier .log de l'expérience et pousse chaque nouvelle
ligne, ainsi que le statut courant, jusqu'à la fin de l'exécution.
"""
import asyncio
from pathlib import Path

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from database import AsyncSessionLocal
from models.experiment import Experiment, ExperimentStatus
from security import decode_token
from utils.file_utils import logs_dir

router = APIRouter()


@router.websocket("/ws/experiments/{experiment_id}/logs")
async def experiment_logs_ws(websocket: WebSocket, experiment_id: str) -> None:
    """Streame les logs d'une expérience ligne par ligne via WebSocket."""
    token = websocket.query_params.get("token", "")
    payload = decode_token(token)
    if payload is None or payload.get("type") != "access":
        await websocket.close(code=4401)  # non autorisé
        return

    user_id = payload.get("sub")
    await websocket.accept()

    log_file = logs_dir() / f"{experiment_id}.log"
    last_pos = 0

    try:
        while True:
            # Lecture incrémentale du fichier de log.
            if log_file.exists():
                with open(log_file, encoding="utf-8") as f:
                    f.seek(last_pos)
                    new = f.read()
                    last_pos = f.tell()
                if new:
                    for line in new.splitlines():
                        await websocket.send_json({"type": "log", "line": line})

            # Vérification du statut + envoi des métriques courantes.
            async with AsyncSessionLocal() as db:
                exp = await db.get(Experiment, experiment_id)
                if exp is None or exp.user_id != user_id:
                    await websocket.close(code=4404)
                    return
                await websocket.send_json({"type": "status", "status": exp.status.value})
                if exp.status in (ExperimentStatus.success, ExperimentStatus.failed):
                    # Dernière lecture des logs résiduels puis fermeture.
                    await asyncio.sleep(0.3)
                    if log_file.exists():
                        with open(log_file, encoding="utf-8") as f:
                            f.seek(last_pos)
                            for line in f.read().splitlines():
                                await websocket.send_json({"type": "log", "line": line})
                    await websocket.send_json({"type": "done", "status": exp.status.value})
                    await websocket.close()
                    return

            await asyncio.sleep(0.7)
    except WebSocketDisconnect:
        return
    except Exception:
        await websocket.close()
