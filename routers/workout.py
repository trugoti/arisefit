from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Exercise, RANK_CONFIG, User, WorkoutLog, get_rank
from schemas import DifficultySave, WorkoutLogCreate
from services.achievement_service import check_and_award_achievements
from services.performance_service import recalculate_progression_for_variation
from services.wellness_service import build_weekly_adherence

router = APIRouter(prefix="/api", tags=["workout"])


@router.post("/workout-logs")
async def log_set(
    data: WorkoutLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != data.user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    user = db.query(User).filter(User.id == data.user_id).first()
    exercise = db.query(Exercise).filter(Exercise.id == data.exercise_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")
    if data.variation_used not in (exercise.variations or []):
        raise HTTPException(status_code=400, detail="Invalid variation for exercise")

    xp_earned   = exercise.base_xp + max(0, (data.reps - 5) // 5)
    mana_earned = RANK_CONFIG.get(user.rank, RANK_CONFIG["E-Rank"])["mana_per_set"]

    log = WorkoutLog(
        user_id=data.user_id, exercise_id=data.exercise_id,
        variation_used=data.variation_used, reps=data.reps,
        set_number=data.set_number, xp_earned=xp_earned, mana_earned=mana_earned,
    )
    db.add(log)

    old_rank  = user.rank
    db.query(User).filter(User.id == data.user_id).update(
        {
            User.xp: User.xp + xp_earned,
            User.mana: User.mana + mana_earned,
        },
        synchronize_session=False,
    )
    db.flush()
    user = db.query(User).filter(User.id == data.user_id).first()
    user.rank = get_rank(user.xp)

    new_achievements = check_and_award_achievements(user, db)
    adherence = build_weekly_adherence(data.user_id, db)
    rank_up = user.rank != old_rank
    db.commit()
    db.refresh(user)
    db.refresh(log)

    return {
        "log_id":           log.id,
        "xp_earned":        xp_earned,
        "mana_earned":      mana_earned,
        "total_xp":         user.xp,
        "total_mana":       user.mana,
        "rank":             user.rank,
        "rank_up":          rank_up,
        "new_rank":         user.rank if rank_up else None,
        "new_achievements": new_achievements,
        "adherence":        adherence,
    }


@router.get("/workout-logs/{user_id}")
async def get_logs(
    user_id: int,
    limit: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    rows = (
        db.query(WorkoutLog, Exercise)
        .join(Exercise, WorkoutLog.exercise_id == Exercise.id)
        .filter(WorkoutLog.user_id == user_id)
        .order_by(WorkoutLog.logged_at.desc())
        .limit(limit).all()
    )
    return [
        {
            "id":             r.WorkoutLog.id,
            "exercise_name":  r.Exercise.name,
            "exercise_icon":  r.Exercise.icon,
            "variation_used": r.WorkoutLog.variation_used,
            "reps":           r.WorkoutLog.reps,
            "set_number":     r.WorkoutLog.set_number,
            "xp_earned":      r.WorkoutLog.xp_earned,
            "mana_earned":    r.WorkoutLog.mana_earned,
            "difficulty":     r.WorkoutLog.difficulty,
            "logged_at":      r.WorkoutLog.logged_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/workout-logs/{log_id}/difficulty")
async def save_difficulty(
    log_id: int,
    data: DifficultySave,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    log = db.query(WorkoutLog).filter(WorkoutLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    if log.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden")
    log.difficulty = data.difficulty
    log.rpe = data.rpe
    log.pain_area = data.pain_area
    log.technique_ok = data.technique_ok
    progression = recalculate_progression_for_variation(log.user_id, log.exercise_id, log.variation_used, db)
    db.commit()
    return {"ok": True, "progression": progression}


@router.get("/personal-records/{user_id}")
async def get_personal_records(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    rows = (
        db.query(
            Exercise.id,
            Exercise.name,
            Exercise.icon,
            WorkoutLog.variation_used,
            func.max(WorkoutLog.reps).label("max_reps"),
            func.max(WorkoutLog.logged_at).label("achieved_at"),
        )
        .join(WorkoutLog, WorkoutLog.exercise_id == Exercise.id)
        .filter(WorkoutLog.user_id == user_id)
        .group_by(Exercise.id, Exercise.name, Exercise.icon, WorkoutLog.variation_used)
        .all()
    )
    # Keep only the best variation per exercise
    best: dict[int, dict] = {}
    for r in rows:
        if r.id not in best or r.max_reps > best[r.id]["max_reps"]:
            best[r.id] = {
                "exercise_id":     r.id,
                "exercise_name":   r.name,
                "exercise_icon":   r.icon,
                "variation_used":  r.variation_used,
                "max_reps":        r.max_reps,
                "achieved_at":     r.achieved_at.isoformat() if r.achieved_at else None,
            }
    return list(best.values())
