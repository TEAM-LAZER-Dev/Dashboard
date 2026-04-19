"""
logs.py – Live-Log-Streaming via WebSocket
WS /logs/{bot_name}  → streamt die Log-Datei des Bots in Echtzeit

Logs liegen im gemounteten Volume unter /data/logs/{bot_name}.log
"""

import asyncio
import aiofiles
import os
from pathlib import Path

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException
from jose import JWTError, jwt

router = APIRouter()

LOG_DIR   = Path("/data/logs")
SECRET    = os.getenv("JWT_SECRET", "BITTE_IN_ENV_AENDERN")
ALGORITHM = "HS256"

MANAGED_BOTS = ["tl-hub", "tl-shop", "veigars-smp"]


def _verify_ws_token(token: str) -> dict:
    """WebSockets können keinen Authorization-Header senden → Token als Query-Param."""
    try:
        payload = jwt.decode(token, SECRET, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return {}


@router.websocket("/{bot_name}")
async def stream_logs(
    websocket: WebSocket,
    bot_name: str,
    token: str = Query(...),          # ?token=<jwt>
    lines: int = Query(50),           # Letzte N Zeilen beim Connect schicken
):
    payload = _verify_ws_token(token)
    if not payload.get("sub"):
        await websocket.close(code=4001, reason="Nicht autorisiert")
        return

    if bot_name not in MANAGED_BOTS:
        await websocket.close(code=4004, reason="Unbekannter Bot")
        return

    log_file = LOG_DIR / f"{bot_name}.log"

    await websocket.accept()

    # Letzte N Zeilen sofort senden (History)
    if log_file.exists():
        try:
            async with aiofiles.open(log_file, "r", encoding="utf-8", errors="replace") as f:
                content = await f.read()
            history = content.splitlines()[-lines:]
            for line in history:
                await websocket.send_text(line)
        except Exception:
            pass

    # Dann live weiter-streamen (tail -f)
    try:
        async with aiofiles.open(log_file, "r", encoding="utf-8", errors="replace") as f:
            await f.seek(0, 2)      # An das Ende der Datei springen
            while True:
                line = await f.readline()
                if line:
                    await websocket.send_text(line.rstrip())
                else:
                    await asyncio.sleep(0.3)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.close(code=1011, reason=str(e))
