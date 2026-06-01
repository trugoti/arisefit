from datetime import datetime, timedelta
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from models import User, WorkoutLog, AssessmentResult, RANK_CONFIG, RANK_ORDER, get_next_rank


def _streak(user_id: int, db: Session) -> int:
    streak, check = 0, datetime.utcnow().date()
    while True:
        if db.query(WorkoutLog).filter(
            WorkoutLog.user_id == user_id,
            func.date(WorkoutLog.logged_at) == check,
        ).first():
            streak += 1
            check -= timedelta(days=1)
        else:
            break
    return streak


def _user_dict(user: User, db: Session) -> dict:
    total_sets = (
        db.query(func.count(WorkoutLog.id))
        .filter(WorkoutLog.user_id == user.id).scalar() or 0
    )
    streak   = _streak(user.id, db)
    cfg      = RANK_CONFIG.get(user.rank, RANK_CONFIG["E-Rank"])
    next_r   = get_next_rank(user.rank)
    next_xp  = RANK_CONFIG[next_r]["min_xp"] if next_r else cfg["max_xp"]
    cur_xp   = cfg["min_xp"]
    span     = next_xp - cur_xp
    progress = min(100, int((user.xp - cur_xp) / span * 100)) if span > 0 else 100
    is_assessed = db.query(AssessmentResult).filter(
        AssessmentResult.user_id == user.id).first() is not None

    return {
        "id": user.id, "name": user.name, "email": user.email,
        "xp": user.xp, "mana": user.mana, "rank": user.rank,
        "weight_kg": user.weight_kg, "height_cm": user.height_cm,
        "total_sets": total_sets, "streak": streak,
        "xp_progress": progress,
        "xp_to_next": max(0, next_xp - user.xp) if next_r else 0,
        "next_rank": next_r, "is_assessed": is_assessed,
    }


def get_streak_calendar(user_id: int, db: Session, days: int = 90) -> list[dict]:
    since = datetime.utcnow().date() - timedelta(days=days)
    rows  = (
        db.query(func.date(WorkoutLog.logged_at).label("d"),
                 func.count(WorkoutLog.id).label("c"))
        .filter(WorkoutLog.user_id == user_id,
                func.date(WorkoutLog.logged_at) >= since)
        .group_by(func.date(WorkoutLog.logged_at))
        .all()
    )
    return [{"date": str(r.d), "count": r.c} for r in rows]
