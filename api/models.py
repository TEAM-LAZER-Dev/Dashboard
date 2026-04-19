from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class Role(str, Enum):
    admin = "admin"
    supporter = "supporter"


# ── Auth ──────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None


# ── User Management ───────────────────────────

class UserCreate(BaseModel):
    email: str
    password: str
    role: Role = Role.supporter

class UserOut(BaseModel):
    id: int
    email: str
    role: Role


# ── Bots ──────────────────────────────────────

class BotStatus(BaseModel):
    name: str
    container_id: Optional[str]
    status: str          # running, stopped, restarting, not_found
    uptime_seconds: Optional[int]
    restarts: int = 0
    image: Optional[str]

class BotAction(BaseModel):
    action: str          # start, stop, restart


# ── Logs ──────────────────────────────────────

class LogLine(BaseModel):
    timestamp: str
    level: str
    text: str


# ── Stats ─────────────────────────────────────

class BotStats(BaseModel):
    name: str
    guild_count: int = 0
    user_count: int = 0
    uptime_seconds: int = 0
    last_updated: Optional[str]

class DashboardStats(BaseModel):
    bots: List[BotStats]
    total_warns_in_db: int
    total_users_in_db: int


# ── Warn Management ───────────────────────────

class WarnEntry(BaseModel):
    id: int
    user_id: int
    guild_id: int
    points: int
    reason: Optional[str]
    timestamp: str

class WarnSummary(BaseModel):
    user_id: int
    guild_id: int
    total_points: int
    entry_count: int
