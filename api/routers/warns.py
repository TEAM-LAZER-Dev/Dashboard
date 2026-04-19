"""
warns.py – Warn-Verwaltung aus hub.db
GET    /warns               → Übersicht aller User-Warnpunkte  (Supporter+)
GET    /warns/{user_id}     → Alle Einträge eines Users         (Supporter+)
DELETE /warns/{user_id}     → Warnungen löschen                 (Admin only)
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List

from models import WarnEntry, WarnSummary
from security import get_current_user, require_admin
from database import (
    get_warn_summaries,
    get_warns_for_user,
    clear_warns_for_user,
)

router = APIRouter()


@router.get("", response_model=List[WarnSummary])
async def list_warns(_: dict = Depends(get_current_user)):
    return get_warn_summaries()


@router.get("/{user_id}", response_model=List[WarnEntry])
async def user_warns(user_id: int, _: dict = Depends(get_current_user)):
    entries = get_warns_for_user(user_id)
    if not entries:
        raise HTTPException(status_code=404, detail="Keine Warnungen für diesen User")
    return entries


@router.delete("/{user_id}")
async def clear_warns(user_id: int, _: dict = Depends(require_admin)):
    ok = clear_warns_for_user(user_id)
    if not ok:
        raise HTTPException(status_code=500, detail="Löschen fehlgeschlagen (hub.db nicht erreichbar?)")
    return {"ok": True, "user_id": user_id, "message": "Alle Warnungen gelöscht"}
