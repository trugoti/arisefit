from concurrent.futures import ThreadPoolExecutor

from fastapi import FastAPI
from fastapi.testclient import TestClient

from auth import create_access_token
from models import ACHIEVEMENT_DEFS, Exercise, User, UserAchievement, WorkoutLog


def _headers(user_id: int) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def _seed_user(db_session, name: str, email: str) -> User:
    user = User(name=name, email=email)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _seed_exercise(db_session) -> Exercise:
    exercise = Exercise(
        name="Flexao Concorrente",
        category="push",
        icon="💪",
        base_xp=10,
        variations=["Normal", "Diamante"],
    )
    db_session.add(exercise)
    db_session.commit()
    db_session.refresh(exercise)
    return exercise


def test_concurrent_log_set_unlocks_first_set_once(app: FastAPI, db_session):
    user = _seed_user(db_session, "Runner", "runner@example.com")
    exercise = _seed_exercise(db_session)
    payload = {
        "user_id": user.id,
        "exercise_id": exercise.id,
        "reps": 10,
        "variation_used": "Normal",
        "set_number": 1,
    }

    def _post_log():
        with TestClient(app) as local_client:
            return local_client.post("/api/workout-logs", json=payload, headers=_headers(user.id))

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: _post_log(), range(2)))

    assert all(r.status_code == 200 for r in responses)
    db_session.expire_all()
    count_first_set = (
        db_session.query(UserAchievement)
        .filter(UserAchievement.user_id == user.id, UserAchievement.achievement_code == "first_set")
        .count()
    )
    assert count_first_set == 1
    assert db_session.query(WorkoutLog).filter(WorkoutLog.user_id == user.id).count() == 2


def test_concurrent_weekly_boss_defeat_awards_bonus_once(app: FastAPI, db_session):
    user = _seed_user(db_session, "Boss", "boss@example.com")
    exercise = _seed_exercise(db_session)
    for i in range(20):
        db_session.add(
            WorkoutLog(
                user_id=user.id,
                exercise_id=exercise.id,
                variation_used="Normal",
                reps=10,
                set_number=i + 1,
                xp_earned=10,
                mana_earned=1,
            )
        )
    db_session.commit()

    with TestClient(app) as client:
        boss_info = client.get(f"/api/weekly-boss/{user.id}", headers=_headers(user.id)).json()
        assert boss_info["target_sets"] <= 20

    def _defeat():
        with TestClient(app) as local_client:
            return local_client.post(f"/api/weekly-boss/{user.id}/defeat", headers=_headers(user.id))

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: _defeat(), range(2)))

    bodies = [r.json() for r in responses]
    assert all(r.status_code == 200 for r in responses)
    defeated_count = sum(1 for b in bodies if b.get("defeated") is True)
    bonus_awarded_count = sum(1 for b in bodies if b.get("bonus_xp_awarded", 0) > 0)
    assert defeated_count == 1
    assert bonus_awarded_count == 1


def test_parallel_workout_logs_keep_totals_consistent(app: FastAPI, db_session):
    user = _seed_user(db_session, "Load", "load@example.com")
    exercise = _seed_exercise(db_session)
    request_count = 20
    reps = 10
    expected_xp_per_set = exercise.base_xp + max(0, (reps - 5) // 5)
    expected_mana_per_set = 1  # E-Rank default in RANK_CONFIG

    payload = {
        "user_id": user.id,
        "exercise_id": exercise.id,
        "reps": reps,
        "variation_used": "Normal",
        "set_number": 1,
    }

    def _post_log():
        with TestClient(app) as local_client:
            return local_client.post("/api/workout-logs", json=payload, headers=_headers(user.id))

    with ThreadPoolExecutor(max_workers=8) as pool:
        responses = list(pool.map(lambda _: _post_log(), range(request_count)))

    assert all(r.status_code == 200 for r in responses)
    db_session.expire_all()

    logs_count = db_session.query(WorkoutLog).filter(WorkoutLog.user_id == user.id).count()
    assert logs_count == request_count

    refreshed_user = db_session.query(User).filter(User.id == user.id).first()
    assert refreshed_user is not None
    earned_codes = {
        row.achievement_code
        for row in db_session.query(UserAchievement).filter(UserAchievement.user_id == user.id).all()
    }
    reward_map = {a["code"]: a["reward_xp"] for a in ACHIEVEMENT_DEFS}
    total_achievement_xp = sum(reward_map.get(code, 0) for code in earned_codes)
    total_achievement_mana = sum(reward_map.get(code, 0) // 5 for code in earned_codes)

    total_log_xp = sum(
        row.xp_earned for row in db_session.query(WorkoutLog).filter(WorkoutLog.user_id == user.id).all()
    )
    total_log_mana = sum(
        row.mana_earned for row in db_session.query(WorkoutLog).filter(WorkoutLog.user_id == user.id).all()
    )
    assert total_log_xp == request_count * expected_xp_per_set
    assert total_log_mana >= request_count * expected_mana_per_set
    assert refreshed_user.xp == total_log_xp + total_achievement_xp
    assert refreshed_user.mana == total_log_mana + total_achievement_mana

    first_set_count = (
        db_session.query(UserAchievement)
        .filter(UserAchievement.user_id == user.id, UserAchievement.achievement_code == "first_set")
        .count()
    )
    assert first_set_count == 1
