from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import BodyCheckin, HabitLog, RecoveryLog, User, ExerciseProgression
from schemas import BodyCheckinCreate, HabitLogCreate, RecoveryLogCreate
from services.plan_service import _monday_of_week
from services.wellness_service import build_weekly_adherence, recovery_recommendation

router = APIRouter(prefix="/api/wellness", tags=["wellness"])


def _ensure_owner(current_user: User, user_id: int) -> None:
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")


@router.post("/checkins/{user_id}")
async def create_or_update_body_checkin(
    user_id: int,
    data: BodyCheckinCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    week_start = _monday_of_week(datetime.utcnow())
    row = db.query(BodyCheckin).filter(
        BodyCheckin.user_id == user_id,
        BodyCheckin.week_start == week_start,
    ).first()
    if not row:
        row = BodyCheckin(user_id=user_id, week_start=week_start)
        db.add(row)
    row.weight_kg = data.weight_kg
    row.waist_cm = data.waist_cm
    row.energy_level = data.energy_level
    row.sleep_quality = data.sleep_quality
    row.pain_level = data.pain_level
    row.photo_front = data.photo_front
    row.photo_side = data.photo_side
    row.notes = data.notes
    db.commit()
    return {"ok": True, "week_start": week_start}


@router.get("/checkins/{user_id}")
async def get_body_checkins(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    rows = (
        db.query(BodyCheckin)
        .filter(BodyCheckin.user_id == user_id)
        .order_by(BodyCheckin.created_at.desc())
        .limit(12)
        .all()
    )
    return [
        {
            "week_start": r.week_start,
            "weight_kg": r.weight_kg,
            "waist_cm": r.waist_cm,
            "energy_level": r.energy_level,
            "sleep_quality": r.sleep_quality,
            "pain_level": r.pain_level,
            "photo_front": r.photo_front,
            "photo_side": r.photo_side,
            "notes": r.notes,
        }
        for r in rows
    ]


@router.post("/recovery/{user_id}")
async def create_or_update_recovery(
    user_id: int,
    data: RecoveryLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    day_key = str(datetime.utcnow().date())
    rec = db.query(RecoveryLog).filter(
        RecoveryLog.user_id == user_id,
        RecoveryLog.day_key == day_key,
    ).first()
    if not rec:
        rec = RecoveryLog(user_id=user_id, day_key=day_key, soreness=data.soreness, readiness=data.readiness)
        db.add(rec)
    rec.soreness = data.soreness
    rec.readiness = data.readiness
    rec.pain_area = data.pain_area
    rec.recommendation = recovery_recommendation(data.soreness, data.readiness, data.pain_area)
    db.commit()
    return {"ok": True, "day_key": day_key, "recommendation": rec.recommendation}


@router.post("/habits/{user_id}")
async def create_or_update_habits(
    user_id: int,
    data: HabitLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    day_key = str(datetime.utcnow().date())
    row = db.query(HabitLog).filter(HabitLog.user_id == user_id, HabitLog.day_key == day_key).first()
    if not row:
        row = HabitLog(user_id=user_id, day_key=day_key)
        db.add(row)
    row.protein_g = data.protein_g
    row.water_ml = data.water_ml
    row.sleep_hours = data.sleep_hours
    row.steps = data.steps
    db.commit()
    return {"ok": True, "day_key": day_key}


@router.get("/adherence/{user_id}")
async def get_adherence(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    summary = build_weekly_adherence(user_id, db)
    db.commit()
    return summary


@router.get("/progression/{user_id}")
async def get_progression(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_owner(current_user, user_id)
    rows = (
        db.query(ExerciseProgression)
        .filter(ExerciseProgression.user_id == user_id)
        .order_by(ExerciseProgression.last_recalculated_at.desc())
        .all()
    )
    return [
        {
            "exercise_id": r.exercise_id,
            "variation": r.variation,
            "good_sessions": r.good_sessions,
            "total_sessions": r.total_sessions,
            "recommend_next": r.recommend_next,
        }
        for r in rows
    ]
