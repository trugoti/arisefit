import re
from contextlib import asynccontextmanager

import pymysql
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from config import CORS_ORIGINS, DATABASE_URL, engine, EXERCISE_MUSCLES
from database import seed_exercises, get_db
from models import Base

from routers import users, exercises, assessment, weekly_plan, workout, missions, achievements, leaderboard, ai, wellness


def _migrate_muscles(db) -> None:
    from models import Exercise
    from sqlalchemy.orm.attributes import flag_modified
    updated = False
    for ex in db.query(Exercise).all():
        if ex.muscles is None and ex.name in EXERCISE_MUSCLES:
            ex.muscles = EXERCISE_MUSCLES[ex.name]
            flag_modified(ex, "muscles")
            updated = True
    if updated:
        db.commit()


def _ensure_database() -> None:
    m = re.match(r"mysql\+pymysql://([^:@]*)(?::([^@]*))?@([^/:]+)(?::\d+)?/(.+)", DATABASE_URL)
    if not m:
        return
    user, password, host, db_name = m.group(1), m.group(2) or "", m.group(3), m.group(4)
    conn = pymysql.connect(host=host, user=user, password=password, charset="utf8mb4")
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        conn.commit()
    finally:
        conn.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    _ensure_database()
    Base.metadata.create_all(bind=engine)

    from sqlalchemy import text
    # Add columns to existing DBs that predate them
    migrations = [
        "ALTER TABLE workout_logs ADD COLUMN difficulty VARCHAR(10) NULL",
        "ALTER TABLE users ADD COLUMN weight_kg FLOAT NULL",
        "ALTER TABLE users ADD COLUMN height_cm FLOAT NULL",
        "ALTER TABLE exercises ADD COLUMN is_timed TINYINT(1) NOT NULL DEFAULT 0",
        "UPDATE exercises SET is_timed = 1 WHERE name = 'Prancha'",
        "ALTER TABLE exercises ADD COLUMN muscles JSON NULL",
        "ALTER TABLE workout_logs ADD COLUMN rpe INT NULL",
        "ALTER TABLE workout_logs ADD COLUMN pain_area VARCHAR(50) NULL",
        "ALTER TABLE workout_logs ADD COLUMN technique_ok TINYINT(1) NULL",
        (
            "DELETE ua1 FROM user_achievements ua1 "
            "INNER JOIN user_achievements ua2 "
            "ON ua1.user_id = ua2.user_id "
            "AND ua1.achievement_code = ua2.achievement_code "
            "AND ua1.id > ua2.id"
        ),
        (
            "DELETE wb1 FROM weekly_boss wb1 "
            "INNER JOIN weekly_boss wb2 "
            "ON wb1.user_id = wb2.user_id "
            "AND wb1.week_start = wb2.week_start "
            "AND wb1.id > wb2.id"
        ),
        "ALTER TABLE user_achievements ADD CONSTRAINT uq_user_achievement_code UNIQUE (user_id, achievement_code)",
        "ALTER TABLE weekly_boss ADD CONSTRAINT uq_weekly_boss_user_week UNIQUE (user_id, week_start)",
        "CREATE INDEX ix_workout_logs_user_logged_at ON workout_logs (user_id, logged_at)",
    ]
    for sql in migrations:
        try:
            with engine.connect() as conn:
                conn.execute(text(sql))
                conn.commit()
        except Exception:
            pass  # Column already exists

    db = next(get_db())
    try:
        seed_exercises(db)
        _migrate_muscles(db)
    finally:
        db.close()

    yield


app = FastAPI(title="Arise Fit – Sistema do Caçador", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory="static"), name="static")

templates = Jinja2Templates(directory="templates")

LAZY_TAB_PARTIALS = frozenset({"activity", "oracle", "wellness", "missions", "ranking", "guide"})


@app.middleware("http")
async def no_cache_static(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"]        = "no-cache"
    elif request.url.path.startswith("/partial/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"]        = "no-cache"
    return response


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/partial/tab/{tab_id}", response_class=HTMLResponse)
async def tab_partial(request: Request, tab_id: str):
    if tab_id not in LAZY_TAB_PARTIALS:
        raise HTTPException(status_code=404)
    return templates.TemplateResponse(f"partials/tabs/{tab_id}.html", {"request": request})


# Register all routers
for router in [
    users.router, exercises.router, assessment.router,
    weekly_plan.router, workout.router, missions.router,
    achievements.router, leaderboard.router, ai.router, wellness.router,
]:
    app.include_router(router)
