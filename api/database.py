"""
database.py – SQLite-Zugriff für:
  - dashboard.db  → User-Verwaltung (eigene DB)
  - hub.db        → Warn-System des tl-hub Bots (gemountetes Volume)
"""

import sqlite3
from pathlib import Path
from typing import Optional, List
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

DASHBOARD_DB = Path("/app/db/dashboard.db")
HUB_DB       = Path("/data/tl-hub/hub.db")


# ─────────────────────────────────────────────
#  Dashboard DB  (Users)
# ─────────────────────────────────────────────

def _get_conn() -> sqlite3.Connection:
    DASHBOARD_DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DASHBOARD_DB))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = _get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            email            TEXT    UNIQUE NOT NULL,
            hashed_password  TEXT    NOT NULL,
            role             TEXT    NOT NULL DEFAULT 'supporter'
        )
    """)
    conn.commit()
    conn.close()


def create_user(email: str, password: str, role: str = "supporter") -> Optional[dict]:
    conn = _get_conn()
    try:
        hashed = pwd_context.hash(password)
        conn.execute(
            "INSERT INTO users (email, hashed_password, role) VALUES (?, ?, ?)",
            (email, hashed, role),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        return dict(row) if row else None
    except sqlite3.IntegrityError:
        return None          # E-Mail existiert bereits
    finally:
        conn.close()


def get_user_by_email(email: str) -> Optional[dict]:
    conn = _get_conn()
    try:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_all_users() -> List[dict]:
    conn = _get_conn()
    try:
        rows = conn.execute("SELECT id, email, role FROM users ORDER BY id").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def delete_user(user_id: int) -> bool:
    conn = _get_conn()
    try:
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()
        return True
    finally:
        conn.close()


def update_user_role(user_id: int, role: str) -> bool:
    conn = _get_conn()
    try:
        conn.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
        conn.commit()
        return True
    finally:
        conn.close()


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


# ─────────────────────────────────────────────
#  Hub DB  (Warns aus tl-hub)
# ─────────────────────────────────────────────

def _get_hub_conn() -> Optional[sqlite3.Connection]:
    if not HUB_DB.exists():
        return None
    conn = sqlite3.connect(str(HUB_DB))
    conn.row_factory = sqlite3.Row
    return conn


def get_warn_summaries() -> List[dict]:
    conn = _get_hub_conn()
    if not conn:
        return []
    try:
        rows = conn.execute("""
            SELECT
                user_id,
                guild_id,
                SUM(points)  AS total_points,
                COUNT(*)     AS entry_count
            FROM warns
            GROUP BY user_id, guild_id
            ORDER BY total_points DESC
            LIMIT 200
        """).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_warns_for_user(user_id: int) -> List[dict]:
    conn = _get_hub_conn()
    if not conn:
        return []
    try:
        rows = conn.execute(
            "SELECT * FROM warns WHERE user_id = ? ORDER BY timestamp DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def clear_warns_for_user(user_id: int) -> bool:
    conn = _get_hub_conn()
    if not conn:
        return False
    try:
        conn.execute("DELETE FROM warns WHERE user_id = ?", (user_id,))
        conn.commit()
        return True
    finally:
        conn.close()


def get_total_warn_count() -> int:
    conn = _get_hub_conn()
    if not conn:
        return 0
    try:
        row = conn.execute("SELECT COUNT(*) AS c FROM warns").fetchone()
        return row["c"] if row else 0
    finally:
        conn.close()
