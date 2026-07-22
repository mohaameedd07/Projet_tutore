"""Gestionnaire de connexions WebSocket pour les logs/métriques en temps réel.

Chaque expérience possède un "canal" identifié par son id. Les workers
publient des messages (logs, métriques) qui sont diffusés à tous les clients
WebSocket abonnés à ce canal.
"""
import asyncio
from collections import defaultdict

from fastapi import WebSocket


class WebSocketManager:
    """Gère les abonnements WebSocket par canal (id d'expérience)."""

    def __init__(self) -> None:
        self._channels: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, channel: str, ws: WebSocket) -> None:
        """Accepte et enregistre une nouvelle connexion sur un canal."""
        await ws.accept()
        async with self._lock:
            self._channels[channel].add(ws)

    async def disconnect(self, channel: str, ws: WebSocket) -> None:
        """Retire une connexion d'un canal."""
        async with self._lock:
            self._channels[channel].discard(ws)
            if not self._channels[channel]:
                self._channels.pop(channel, None)

    async def broadcast(self, channel: str, message: dict) -> None:
        """Diffuse un message JSON à tous les clients d'un canal."""
        dead: list[WebSocket] = []
        for ws in list(self._channels.get(channel, set())):
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            await self.disconnect(channel, ws)


# Instance partagée par l'application.
ws_manager = WebSocketManager()
