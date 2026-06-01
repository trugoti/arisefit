import hashlib
import random
from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import User, WorkoutLog, WeeklyBoss, Exercise, RANK_CONFIG, get_rank
from config import MISSION_POOL, BOSS_NAMES
from services.plan_service import _monday_of_week


def get_daily_missions(user_id: int, db: Session) -> list[dict]:
    today = datetime.utcnow().date()
    rows  = db.query(WorkoutLog, Exercise).join(
        Exercise, WorkoutLog.exercise_id == Exercise.id
    ).filter(WorkoutLog.user_id == user_id,
             func.date(WorkoutLog.logged_at) == today).all()

    total_sets    = len(rows)
    total_reps    = sum(r.WorkoutLog.reps for r in rows)
    exercises_done = len({r.WorkoutLog.exercise_id for r in rows})
    push_sets     = sum(1 for r in rows if r.Exercise.category == "push")
    pull_sets     = sum(1 for r in rows if r.Exercise.category == "pull")
    core_sets     = sum(1 for r in rows if r.Exercise.category == "core")

    progress_map = {
        "sets": total_sets, "push": push_sets, "pull": pull_sets,
        "core": core_sets,  "variety": exercises_done, "reps": total_reps,
    }

    seed_val = int(hashlib.md5(f"{user_id}{today}".encode()).hexdigest()[:8], 16)
    rng      = random.Random(seed_val)
    selected = rng.sample(MISSION_POOL, 3)

    result = []
    for m in selected:
        prog = progress_map.get(m["unit"], 0)
        done = prog >= m["target"]
        pct  = min(100, int(prog / m["target"] * 100))
        result.append({**m, "progress": prog, "completed": done, "percentage": pct})
    return result


def get_or_create_weekly_boss(user_id: int, db: Session) -> dict:
    user       = db.query(User).filter(User.id == user_id).first()
    week_start = _monday_of_week(datetime.utcnow())

    boss = db.query(WeeklyBoss).filter(
        WeeklyBoss.user_id == user_id,
        WeeklyBoss.week_start == week_start,
    ).first()

    if not boss:
        cfg  = RANK_CONFIG.get(user.rank, RANK_CONFIG["E-Rank"])
        info = BOSS_NAMES.get(user.rank, BOSS_NAMES["E-Rank"])
        boss = WeeklyBoss(
            user_id=user_id, week_start=week_start,
            boss_name=info["name"], boss_icon=info["icon"],
            target_sets=cfg["boss_sets"], bonus_xp=cfg["boss_bonus_xp"],
        )
        db.add(boss)
        try:
            db.commit()
            db.refresh(boss)
        except IntegrityError:
            db.rollback()
            boss = db.query(WeeklyBoss).filter(
                WeeklyBoss.user_id == user_id,
                WeeklyBoss.week_start == week_start,
            ).first()

    # Count sets logged this week (live)
    week_dt = datetime.strptime(week_start, "%Y-%m-%d")
    current = db.query(func.count(WorkoutLog.id)).filter(
        WorkoutLog.user_id == user_id,
        WorkoutLog.logged_at >= week_dt,
        WorkoutLog.logged_at < week_dt + timedelta(days=7),
    ).scalar() or 0

    pct = min(100, int(current / boss.target_sets * 100))
    return {
        "week_start": boss.week_start,
        "boss_name":  boss.boss_name,
        "boss_icon":  boss.boss_icon,
        "target_sets": boss.target_sets,
        "current_sets": current,
        "bonus_xp":   boss.bonus_xp,
        "defeated":   boss.defeated,
        "percentage": pct,
    }


def try_defeat_boss(user_id: int, db: Session) -> dict:
    week_start = _monday_of_week(datetime.utcnow())
    boss = db.query(WeeklyBoss).filter(
        WeeklyBoss.user_id == user_id,
        WeeklyBoss.week_start == week_start,
    ).first()
    if not boss:
        get_or_create_weekly_boss(user_id, db)
        boss = db.query(WeeklyBoss).filter(
            WeeklyBoss.user_id == user_id,
            WeeklyBoss.week_start == week_start,
        ).first()
    if not boss or boss.defeated:
        return {"defeated": False, "bonus_xp_awarded": 0}

    week_dt = datetime.strptime(week_start, "%Y-%m-%d")
    current = db.query(func.count(WorkoutLog.id)).filter(
        WorkoutLog.user_id == user_id,
        WorkoutLog.logged_at >= week_dt,
        WorkoutLog.logged_at < week_dt + timedelta(days=7),
    ).scalar() or 0

    if current < boss.target_sets:
        return {"defeated": False, "bonus_xp_awarded": 0}

    updated = db.query(WeeklyBoss).filter(
        WeeklyBoss.id == boss.id,
        WeeklyBoss.defeated.is_(False),
    ).update(
        {
            WeeklyBoss.defeated: True,
            WeeklyBoss.defeated_at: datetime.utcnow(),
        },
        synchronize_session=False,
    )
    if updated == 0:
        db.rollback()
        return {"defeated": False, "bonus_xp_awarded": 0}

    user = db.query(User).filter(User.id == user_id).first()
    user.xp   += boss.bonus_xp
    user.mana += boss.bonus_xp // 5
    user.rank  = get_rank(user.xp)
    db.commit(); db.refresh(user)

    return {
        "defeated": True,
        "bonus_xp_awarded": boss.bonus_xp,
        "total_xp": user.xp,
        "rank": user.rank,
    }
