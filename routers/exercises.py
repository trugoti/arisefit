from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import AssessmentResult, Exercise, User, WorkoutLog

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


@router.get("")
async def list_exercises(db: Session = Depends(get_db)):
    return [
        {"id": ex.id, "name": ex.name, "category": ex.category,
         "description": ex.description, "icon": ex.icon,
         "base_xp": ex.base_xp, "is_timed": bool(ex.is_timed),
         "muscles": ex.muscles, "variations": ex.variations}
        for ex in db.query(Exercise).all()
    ]


@router.get("/skill-tree/{user_id}")
async def get_skill_tree(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Current variation per exercise based on assessment + most recent log."""
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    assess = db.query(AssessmentResult).filter(AssessmentResult.user_id == user_id).first()
    current: dict[int, str] = {}

    if assess and assess.starting_variations:
        exercises = db.query(Exercise).all()
        name_to_id = {ex.name: ex.id for ex in exercises}
        for name, var in assess.starting_variations.items():
            ex_id = name_to_id.get(name)
            if ex_id:
                current[ex_id] = var

    # Override with most recently used variation per exercise
    rows = (
        db.query(WorkoutLog.exercise_id, WorkoutLog.variation_used)
        .filter(WorkoutLog.user_id == user_id)
        .order_by(WorkoutLog.logged_at.desc())
        .all()
    )
    seen: set[int] = set()
    for row in rows:
        if row.exercise_id not in seen:
            current[row.exercise_id] = row.variation_used
            seen.add(row.exercise_id)

    return current
