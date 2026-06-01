from datetime import datetime

from sqlalchemy.orm import Session

from models import ExerciseProgression, WorkoutLog


def recalculate_progression_for_variation(user_id: int, exercise_id: int, variation: str, db: Session) -> dict:
    rows = (
        db.query(WorkoutLog)
        .filter(
            WorkoutLog.user_id == user_id,
            WorkoutLog.exercise_id == exercise_id,
            WorkoutLog.variation_used == variation,
        )
        .order_by(WorkoutLog.logged_at.desc())
        .limit(8)
        .all()
    )
    total_sessions = len(rows)
    good_sessions = 0
    for row in rows:
        pain_ok = (row.pain_area or "none") == "none"
        rpe_ok = row.rpe is None or row.rpe <= 7
        difficulty_ok = row.difficulty in (None, "facil", "ok")
        technique_ok = row.technique_ok is None or row.technique_ok is True
        if pain_ok and rpe_ok and difficulty_ok and technique_ok:
            good_sessions += 1

    recommend_next = total_sessions >= 6 and good_sessions >= 5
    progress = (
        db.query(ExerciseProgression)
        .filter(
            ExerciseProgression.user_id == user_id,
            ExerciseProgression.exercise_id == exercise_id,
            ExerciseProgression.variation == variation,
        )
        .first()
    )
    if not progress:
        progress = ExerciseProgression(
            user_id=user_id,
            exercise_id=exercise_id,
            variation=variation,
        )
        db.add(progress)

    progress.good_sessions = good_sessions
    progress.total_sessions = total_sessions
    progress.recommend_next = recommend_next
    progress.last_recalculated_at = datetime.utcnow()
    db.flush()
    return {
        "exercise_id": exercise_id,
        "variation": variation,
        "good_sessions": good_sessions,
        "total_sessions": total_sessions,
        "recommend_next": recommend_next,
    }
