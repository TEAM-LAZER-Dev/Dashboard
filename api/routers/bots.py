"""
bots.py – Bot-Steuerung via Docker SDK
GET  /bots          → Status aller Bots
POST /bots/{name}/action  → start | stop | restart  (Admin only)
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List
import docker
import docker.errors

from models import BotStatus, BotAction
from security import get_current_user, require_admin

router = APIRouter()

# Docker-Container-Namen müssen mit docker-compose service-Namen übereinstimmen
MANAGED_BOTS = ["tl-hub", "tl-shop", "veigars-smp"]


def _get_docker():
    try:
        return docker.from_env()
    except Exception:
        raise HTTPException(status_code=503, detail="Docker nicht erreichbar")


def _container_status(client: docker.DockerClient, name: str) -> BotStatus:
    try:
        container = client.containers.get(name)
        attrs = container.attrs

        # Uptime berechnen
        uptime_sec = None
        started = attrs.get("State", {}).get("StartedAt")
        if started and container.status == "running":
            from datetime import datetime, timezone
            start_dt = datetime.fromisoformat(started.replace("Z", "+00:00"))
            now_dt   = datetime.now(timezone.utc)
            uptime_sec = int((now_dt - start_dt).total_seconds())

        restarts = attrs.get("RestartCount", 0)

        return BotStatus(
            name=name,
            container_id=container.short_id,
            status=container.status,          # running / exited / restarting
            uptime_seconds=uptime_sec,
            restarts=restarts,
            image=container.image.tags[0] if container.image.tags else None,
        )
    except docker.errors.NotFound:
        return BotStatus(
            name=name,
            container_id=None,
            status="not_found",
            uptime_seconds=None,
            restarts=0,
        )


@router.get("", response_model=List[BotStatus])
async def get_all_bots(_: dict = Depends(get_current_user)):
    client = _get_docker()
    return [_container_status(client, name) for name in MANAGED_BOTS]


@router.get("/{name}", response_model=BotStatus)
async def get_bot(name: str, _: dict = Depends(get_current_user)):
    if name not in MANAGED_BOTS:
        raise HTTPException(status_code=404, detail=f"Bot '{name}' nicht verwaltet")
    return _container_status(_get_docker(), name)


@router.post("/{name}/action")
async def bot_action(
    name: str,
    body: BotAction,
    _: dict = Depends(require_admin),       # Nur Admins
):
    if name not in MANAGED_BOTS:
        raise HTTPException(status_code=404, detail=f"Bot '{name}' nicht verwaltet")

    client = _get_docker()
    try:
        container = client.containers.get(name)
        if body.action == "start":
            container.start()
        elif body.action == "stop":
            container.stop(timeout=10)
        elif body.action == "restart":
            container.restart(timeout=10)
        else:
            raise HTTPException(status_code=400, detail="Ungültige Aktion (start|stop|restart)")

        return {"ok": True, "bot": name, "action": body.action}

    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"Container '{name}' nicht gefunden")
    except docker.errors.APIError as e:
        raise HTTPException(status_code=500, detail=str(e))
