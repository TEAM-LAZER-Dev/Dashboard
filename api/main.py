"""
main.py – FastAPI Einstiegspunkt
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from database import init_db, create_user, get_user_by_email
from routers import auth, bots, logs, stats, warns, users

# ── Rate Limiter ──────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["60/minute"])

# ── App ───────────────────────────────────────
app = FastAPI(
    title="TL Dashboard API",
    description="Team Lazer – Bot Management Dashboard",
    version="1.0.0",
    docs_url="/docs",        # Im Produktionsbetrieb auf None setzen
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS ──────────────────────────────────────
origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Router ────────────────────────────────────
app.include_router(auth.router,  prefix="/auth",  tags=["Auth"])
app.include_router(bots.router,  prefix="/bots",  tags=["Bots"])
app.include_router(logs.router,  prefix="/logs",  tags=["Logs"])
app.include_router(stats.router, prefix="/stats", tags=["Stats"])
app.include_router(warns.router, prefix="/warns", tags=["Warns"])
app.include_router(users.router, prefix="/users", tags=["Users"])


# ── Startup ───────────────────────────────────
@app.on_event("startup")
async def startup() -> None:
    init_db()

    # Ersten Admin-Account aus .env anlegen (falls noch nicht vorhanden)
    admin_email    = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")
    if admin_email and admin_password:
        if not get_user_by_email(admin_email):
            create_user(admin_email, admin_password, "admin")
            print(f"✅ Admin erstellt: {admin_email}")


@app.get("/health", tags=["System"])
async def health():
    return {"status": "ok", "service": "TL Dashboard API"}
