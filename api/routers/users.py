"""
users.py – User-Verwaltung (Admin only)
GET    /users           → Alle Dashboard-User auflisten
POST   /users           → Neuen User anlegen
DELETE /users/{id}      → User löschen
PATCH  /users/{id}/role → Rolle ändern
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import List

from models import UserCreate, UserOut
from security import require_admin
from database import create_user, get_all_users, delete_user, update_user_role

router = APIRouter()


@router.get("", response_model=List[UserOut])
async def list_users(_: dict = Depends(require_admin)):
    return get_all_users()


@router.post("", response_model=UserOut, status_code=201)
async def add_user(body: UserCreate, _: dict = Depends(require_admin)):
    user = create_user(body.email, body.password, body.role.value)
    if not user:
        raise HTTPException(status_code=409, detail="E-Mail bereits vergeben")
    return user


@router.delete("/{user_id}")
async def remove_user(user_id: int, current: dict = Depends(require_admin)):
    if current["id"] == user_id:
        raise HTTPException(status_code=400, detail="Eigenen Account nicht löschbar")
    delete_user(user_id)
    return {"ok": True}


@router.patch("/{user_id}/role")
async def change_role(user_id: int, role: str, _: dict = Depends(require_admin)):
    if role not in ("admin", "supporter"):
        raise HTTPException(status_code=400, detail="Ungültige Rolle")
    update_user_role(user_id, role)
    return {"ok": True, "user_id": user_id, "new_role": role}
