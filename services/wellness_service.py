from datetime import datetime

from sqlalchemy import func
from sqlalchemy.orm import Session

from models import AdaptiveWeeklyGoal, WeeklyPlan, WorkoutLog
from services.plan_service import _monday_of_week


def recovery_recommendation(soreness: int, readiness: int, pain_area: str | None) -> str:
    pain = (pain_area or "none") != "none"
    if pain or soreness >= 8 or readiness <= 3:
        return "deload"
    if soreness >= 6 or readiness <= 5:
        return "light"
    return "normal"


def build_weekly_adherence(user_id: int, db: Session) -> dict:
    now = datetime.utcnow()
    week_start = _monday_of_week(now)
    plan = (
        db.query(WeeklyPlan)
        .filter(WeeklyPlan.user_id == user_id, WeeklyPlan.week_start == week_start)
        .first()
    )
    target_sets = 0
    if plan and isinstance(plan.plan_data, dict):
        for sess in plan.plan_data.get("sessions", []):
            for ex in sess.get("exercises", []):
                target_sets += int(ex.get("sets", 0))

    week_dt = datetime.strptime(week_start, "%Y-%m-%d")
    week_end = week_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    from datetime import timedelta
    week_end = week_end + timedelta(days=7)
    completed_sets = (
        db.query(func.count(WorkoutLog.id))
        .filter(
            WorkoutLog.user_id == user_id,
            WorkoutLog.logged_at >= week_dt,
            WorkoutLog.logged_at < week_end,
        )
        .scalar()
        or 0
    )
    adherence_pct = int((completed_sets / target_sets) * 100) if target_sets > 0 else 0

    weekday = now.weekday()  # 0..6
    plan_b_active = False
    plan_b_note = None
    if target_sets > 0 and weekday >= 3 and adherence_pct < 40:
        plan_b_active = True
        remaining = max(0, target_sets - completed_sets)
        plan_b_note = f"Plano B ativo: faça {min(remaining, 8)} séries de base esta semana."

    goal = (
        db.query(AdaptiveWeeklyGoal)
        .filter(AdaptiveWeeklyGoal.user_id == user_id, AdaptiveWeeklyGoal.week_start == week_start)
        .first()
    )
    if not goal:
        goal = AdaptiveWeeklyGoal(user_id=user_id, week_start=week_start)
        db.add(goal)
    goal.target_sets = target_sets
    goal.completed_sets = completed_sets
    goal.adherence_pct = adherence_pct
    goal.plan_b_active = plan_b_active
    goal.plan_b_note = plan_b_note
    db.flush()

    return {
        "week_start": week_start,
        "target_sets": target_sets,
        "completed_sets": completed_sets,
        "adherence_pct": adherence_pct,
        "plan_b_active": plan_b_active,
        "plan_b_note": plan_b_note,
    }
