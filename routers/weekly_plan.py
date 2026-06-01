from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import AssessmentResult, Exercise, User, WeeklyPlan
from services.assessment_service import (
    _apply_periodization,
    _build_periodization_profile,
    _call_gemini_assessment, _fallback_plan, _validate_plan,
    _get_schedule, _apply_schedule, _substitute_no_pullup_bar,
)
from services.plan_service import _monday_of_week, _resolve_periodization_week_index

router = APIRouter(prefix="/api/weekly-plan", tags=["weekly-plan"])


@router.get("/{user_id}")
async def get_weekly_plan(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    week_start = _monday_of_week(datetime.utcnow())
    plan = db.query(WeeklyPlan).filter(
        WeeklyPlan.user_id == user_id,
        WeeklyPlan.week_start == week_start,
    ).first()
    if not plan:
        plan = (
            db.query(WeeklyPlan)
            .filter(WeeklyPlan.user_id == user_id)
            .order_by(WeeklyPlan.generated_at.desc())
            .first()
        )
    return ({"week_start": plan.week_start, **plan.plan_data} if plan else None)


@router.post("/generate/{user_id}")
async def regenerate_plan(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    exercises = db.query(Exercise).all()
    assess    = db.query(AssessmentResult).filter(AssessmentResult.user_id == user_id).first()
    answers   = assess.answers if assess else {}
    valid_ids = {ex.id for ex in exercises}
    timed_ids = {ex.id for ex in exercises if ex.is_timed}
    t_days    = answers.get("training_days", "3")
    schedule  = _get_schedule(answers)
    week_start = _monday_of_week(datetime.utcnow())
    week_index = _resolve_periodization_week_index(user_id, week_start, db)
    phase_profile = _build_periodization_profile(week_index)

    ai = _call_gemini_assessment(user, answers, exercises)
    if ai and "sessions" in ai:
        plan_data = _validate_plan({"sessions": ai["sessions"]}, user.rank, valid_ids, timed_ids)
        if plan_data.get("sessions"):
            plan_data = _apply_schedule(plan_data, schedule)
        else:
            plan_data = _fallback_plan(user.rank, exercises, t_days, answers)
    else:
        plan_data = _fallback_plan(user.rank, exercises, t_days, answers)
    plan_data = _substitute_no_pullup_bar(plan_data, exercises, answers)
    plan_data = _apply_periodization(plan_data, user.rank, phase_profile, timed_ids)

    plan = db.query(WeeklyPlan).filter(
        WeeklyPlan.user_id == user_id,
        WeeklyPlan.week_start == week_start,
    ).first()
    from sqlalchemy.orm.attributes import flag_modified
    if plan:
        plan.plan_data    = plan_data
        plan.generated_at = datetime.utcnow()
        flag_modified(plan, "plan_data")
    else:
        db.add(WeeklyPlan(user_id=user_id, week_start=week_start, plan_data=plan_data))
    db.commit()
    return {"week_start": week_start, **plan_data}
