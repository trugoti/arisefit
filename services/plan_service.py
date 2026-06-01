from datetime import datetime, timedelta

from sqlalchemy.orm import Session


def _monday_of_week(dt: datetime) -> str:
    d = dt.date()
    return str(d - timedelta(days=d.weekday()))


def _resolve_periodization_week_index(user_id: int, week_start: str, db: Session) -> int:
    from models import WeeklyPlan

    same_week_plan = db.query(WeeklyPlan).filter(
        WeeklyPlan.user_id == user_id,
        WeeklyPlan.week_start == week_start,
    ).order_by(WeeklyPlan.generated_at.desc()).first()
    if same_week_plan and isinstance(same_week_plan.plan_data, dict):
        idx = same_week_plan.plan_data.get("periodization", {}).get("week_index")
        if isinstance(idx, int) and idx > 0:
            return idx

    all_plans = db.query(WeeklyPlan).filter(WeeklyPlan.user_id == user_id).all()
    max_existing = 0
    for plan in all_plans:
        if not isinstance(plan.plan_data, dict):
            continue
        idx = plan.plan_data.get("periodization", {}).get("week_index")
        if isinstance(idx, int) and idx > max_existing:
            max_existing = idx

    if max_existing > 0:
        return max_existing + (0 if same_week_plan else 1)

    distinct_weeks = db.query(WeeklyPlan.week_start).filter(
        WeeklyPlan.user_id == user_id
    ).distinct().count()
    return max(1, distinct_weeks + (0 if same_week_plan else 1))
