"""
stats.py – Dashboard-Statistiken
GET /stats  → Kombinierte Stats aller Bots + DB-Infos
"""

import json
from pathlib import Path
from fastapi import APIRouter, Depends
from typing import List

from models import DashboardStats, BotStats
from security import get_current_user
from database import get_total_warn_count, get_all_users

router = APIRouter()

STATS_DIR = Path("/data/stats")


def _read_bot_stats(bot_name: str) -> BotStats:
    stats_file = STATS_DIR / f"{bot_name}.json"
    if stats_file.exists():
        try:
            data = json.loads(stats_file.read_text())
            return BotStats(
                name=bot_name,
                guild_count=data.get("guild_count", 0),
                user_count=data.get("user_count", 0),
                uptime_seconds=data.get("uptime_seconds", 0),
                last_updated=data.get("last_updated"),
            )
        except Exception:
            pass
    return BotStats(name=bot_name)


@router.get("", response_model=DashboardStats)
async def get_stats(_: dict = Depends(get_current_user)):
    bots_stats = [
        _read_bot_stats("tl-hub"),
        _read_bot_stats("tl-shop"),
        _read_bot_stats("veigars-smp"),
    ]
    return DashboardStats(
        bots=bots_stats,
        total_warns_in_db=get_total_warn_count(),
        total_users_in_db=len(get_all_users()),
    )
