from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import AssessmentResult, Exercise, RANK_CONFIG, User, WeeklyPlan
from schemas import AssessmentSubmit
from services.assessment_service import (
    _apply_periodization,
    _build_periodization_profile,
    _call_gemini_assessment, _determine_rank_from_answers,
    _fallback_plan, _validate_plan, _get_schedule, _apply_schedule,
    _substitute_no_pullup_bar,
)
from services.plan_service import _monday_of_week, _resolve_periodization_week_index
from services.user_service import _user_dict

router = APIRouter(prefix="/api", tags=["assessment"])


@router.post("/assessment")
async def submit_assessment(
    data: AssessmentSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != data.user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    exercises = db.query(Exercise).all()
    ai        = _call_gemini_assessment(user, data.answers, exercises)
    valid_ids = {ex.id for ex in exercises}
    timed_ids = {ex.id for ex in exercises if ex.is_timed}
    t_days    = data.answers.get("training_days", "3")
    schedule  = _get_schedule(data.answers)
    week_start = _monday_of_week(datetime.utcnow())
    week_index = _resolve_periodization_week_index(user.id, week_start, db)
    phase_profile = _build_periodization_profile(week_index)

    if ai and "recommended_rank" in ai:
        rank       = ai.get("recommended_rank", "E-Rank")
        xp_start   = ai.get("xp_start", RANK_CONFIG.get(rank, {}).get("min_xp", 0))
        coach_msg  = ai.get("coach_message", "Sua jornada começa agora, Caçador! 💎")
        start_vars = ai.get("starting_variations", {})
        plan_data  = _validate_plan({"sessions": ai.get("sessions", [])}, rank, valid_ids, timed_ids)
        if plan_data.get("sessions"):
            plan_data = _apply_schedule(plan_data, schedule)
        else:
            plan_data = _fallback_plan(rank, exercises, t_days, data.answers)
    else:
        rank, xp_start = _determine_rank_from_answers(data.answers)
        coach_msg = (
            f"[SISTEMA] Despertar de {user.name} confirmado. Rank inicial: {rank}. "
            f"Seu plano foi gerado. Que a sua ascensão comece! 💎"
        )
        vi_map     = {"E-Rank": 0, "D-Rank": 1, "C-Rank": 2, "B-Rank": 2, "A-Rank": 3, "S-Rank": 4}
        vi         = vi_map.get(rank, 0)
        start_vars = {ex.name: ex.variations[min(vi, len(ex.variations) - 1)] for ex in exercises}
        plan_data  = _fallback_plan(rank, exercises, t_days, data.answers)

    plan_data = _substitute_no_pullup_bar(plan_data, exercises, data.answers)
    plan_data = _apply_periodization(plan_data, rank, phase_profile, timed_ids)

    if rank not in RANK_CONFIG:
        rank, xp_start = "E-Rank", 0

    user.rank = rank
    user.xp   = max(user.xp, xp_start)
    if data.answers.get("weight_kg"):
        user.weight_kg = float(data.answers["weight_kg"])
    if data.answers.get("height_cm"):
        user.height_cm = float(data.answers["height_cm"])

    existing = db.query(AssessmentResult).filter(AssessmentResult.user_id == user.id).first()
    if existing:
        existing.answers             = data.answers
        existing.recommended_rank    = rank
        existing.starting_variations = start_vars
        existing.coach_message       = coach_msg
        existing.completed_at        = datetime.utcnow()
    else:
        db.add(AssessmentResult(
            user_id=user.id, answers=data.answers, recommended_rank=rank,
            starting_variations=start_vars, coach_message=coach_msg,
        ))

    plan = db.query(WeeklyPlan).filter(
        WeeklyPlan.user_id == user.id,
        WeeklyPlan.week_start == week_start,
    ).first()
    from sqlalchemy.orm.attributes import flag_modified
    if plan:
        plan.plan_data    = plan_data
        plan.generated_at = datetime.utcnow()
        flag_modified(plan, "plan_data")
    else:
        db.add(WeeklyPlan(user_id=user.id, week_start=week_start, plan_data=plan_data))

    db.commit()
    db.refresh(user)
    return {
        "success":             True,
        "coach_message":       coach_msg,
        "recommended_rank":    rank,
        "user":                _user_dict(user, db),
        "weekly_plan":         {"week_start": week_start, **plan_data},
        "starting_variations": start_vars,
    }
