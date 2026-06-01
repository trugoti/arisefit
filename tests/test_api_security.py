from auth import create_access_token
from models import Exercise, User
from routers import ai as ai_router


def _auth_headers(user_id: int) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def _seed_user(db_session, name: str, email: str) -> User:
    user = User(name=name, email=email)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _seed_exercise(db_session) -> Exercise:
    exercise = Exercise(
        name="Flexao",
        category="push",
        icon="💪",
        base_xp=10,
        variations=["Normal", "Diamante"],
    )
    db_session.add(exercise)
    db_session.commit()
    db_session.refresh(exercise)
    return exercise


def test_ownership_forbidden_between_users(client, db_session):
    user_a = _seed_user(db_session, "A", "a@example.com")
    user_b = _seed_user(db_session, "B", "b@example.com")

    response = client.get(f"/api/users/{user_b.id}", headers=_auth_headers(user_a.id))
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_ai_endpoint_returns_429_when_rate_limited(client, db_session, monkeypatch):
    user = _seed_user(db_session, "Rate", "rate@example.com")
    monkeypatch.setattr(ai_router, "check_ai_rate_limit", lambda _user_id: 12)

    response = client.post(f"/api/ai/analyze/{user.id}", headers=_auth_headers(user.id))
    assert response.status_code == 429
    assert "AI rate limit exceeded" in response.json()["detail"]


def test_workout_log_payload_validation_rejects_invalid_reps(client, db_session):
    user = _seed_user(db_session, "Hunter", "hunter@example.com")
    exercise = _seed_exercise(db_session)

    payload = {
        "user_id": user.id,
        "exercise_id": exercise.id,
        "reps": 0,
        "variation_used": "Normal",
        "set_number": 1,
    }
    response = client.post("/api/workout-logs", json=payload, headers=_auth_headers(user.id))
    assert response.status_code == 422


def test_workout_log_rejects_invalid_variation(client, db_session):
    user = _seed_user(db_session, "Hunter2", "hunter2@example.com")
    exercise = _seed_exercise(db_session)
    payload = {
        "user_id": user.id,
        "exercise_id": exercise.id,
        "reps": 10,
        "variation_used": "Invalida",
        "set_number": 1,
    }
    response = client.post("/api/workout-logs", json=payload, headers=_auth_headers(user.id))
    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid variation for exercise"


def test_workout_log_happy_path_returns_progress_totals(client, db_session):
    user = _seed_user(db_session, "Happy", "happy@example.com")
    exercise = _seed_exercise(db_session)
    payload = {
        "user_id": user.id,
        "exercise_id": exercise.id,
        "reps": 10,
        "variation_used": "Normal",
        "set_number": 1,
    }
    response = client.post("/api/workout-logs", json=payload, headers=_auth_headers(user.id))
    assert response.status_code == 200
    body = response.json()
    assert body["log_id"] > 0
    assert body["xp_earned"] > 0
    assert body["mana_earned"] > 0
    assert body["total_xp"] >= body["xp_earned"]
    assert body["total_mana"] >= body["mana_earned"]
    assert body["rank"] in {"E-Rank", "D-Rank", "C-Rank", "B-Rank", "A-Rank", "S-Rank"}


def test_difficulty_update_forbidden_for_other_user(client, db_session):
    user_a = _seed_user(db_session, "Owner", "owner@example.com")
    user_b = _seed_user(db_session, "Other", "other@example.com")
    exercise = _seed_exercise(db_session)
    create_payload = {
        "user_id": user_a.id,
        "exercise_id": exercise.id,
        "reps": 8,
        "variation_used": "Normal",
        "set_number": 1,
    }
    created = client.post("/api/workout-logs", json=create_payload, headers=_auth_headers(user_a.id)).json()
    log_id = created["log_id"]

    response = client.post(
        f"/api/workout-logs/{log_id}/difficulty",
        json={"difficulty": "ok"},
        headers=_auth_headers(user_b.id),
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"


def test_difficulty_update_returns_progression_feedback(client, db_session):
    user = _seed_user(db_session, "Prog", "prog@example.com")
    exercise = _seed_exercise(db_session)
    for i in range(6):
        payload = {
            "user_id": user.id,
            "exercise_id": exercise.id,
            "reps": 10 + i,
            "variation_used": "Normal",
            "set_number": i + 1,
        }
        created = client.post("/api/workout-logs", json=payload, headers=_auth_headers(user.id))
        assert created.status_code == 200
        log_id = created.json()["log_id"]
        diff = client.post(
            f"/api/workout-logs/{log_id}/difficulty",
            json={"difficulty": "ok", "rpe": 6, "pain_area": "none", "technique_ok": True},
            headers=_auth_headers(user.id),
        )
        assert diff.status_code == 200
    progression = client.get(f"/api/wellness/progression/{user.id}", headers=_auth_headers(user.id))
    assert progression.status_code == 200
    assert len(progression.json()) >= 1


def test_missions_forbidden_for_other_user(client, db_session):
    user_a = _seed_user(db_session, "M1", "m1@example.com")
    user_b = _seed_user(db_session, "M2", "m2@example.com")
    response = client.get(f"/api/missions/{user_b.id}", headers=_auth_headers(user_a.id))
    assert response.status_code == 403


def test_achievements_forbidden_for_other_user(client, db_session):
    user_a = _seed_user(db_session, "Ach1", "ach1@example.com")
    user_b = _seed_user(db_session, "Ach2", "ach2@example.com")
    response = client.get(f"/api/achievements/{user_b.id}", headers=_auth_headers(user_a.id))
    assert response.status_code == 403


def test_weekly_plan_forbidden_for_other_user(client, db_session):
    user_a = _seed_user(db_session, "Plan1", "plan1@example.com")
    user_b = _seed_user(db_session, "Plan2", "plan2@example.com")
    response = client.get(f"/api/weekly-plan/{user_b.id}", headers=_auth_headers(user_a.id))
    assert response.status_code == 403


def test_weekly_plan_generation_includes_periodization_metadata(client, db_session):
    user = _seed_user(db_session, "Period", "period@example.com")
    _seed_exercise(db_session)
    response = client.post(f"/api/weekly-plan/generate/{user.id}", headers=_auth_headers(user.id))
    assert response.status_code == 200
    body = response.json()
    assert "periodization" in body
    assert body["periodization"]["week_index"] >= 1
    assert body["periodization"]["cycle_week"] in {1, 2, 3, 4}
    assert body["periodization"]["phase_code"] in {"base", "build_1", "build_2", "deload"}


def test_wellness_checkin_and_adherence_endpoints(client, db_session):
    user = _seed_user(db_session, "Well", "well@example.com")
    _seed_exercise(db_session)

    checkin_payload = {
        "weight_kg": 78.2,
        "waist_cm": 86.5,
        "energy_level": 7,
        "sleep_quality": 6,
        "pain_level": 2,
    }
    r1 = client.post(f"/api/wellness/checkins/{user.id}", json=checkin_payload, headers=_auth_headers(user.id))
    assert r1.status_code == 200
    r2 = client.get(f"/api/wellness/checkins/{user.id}", headers=_auth_headers(user.id))
    assert r2.status_code == 200
    assert len(r2.json()) >= 1

    r3 = client.get(f"/api/wellness/adherence/{user.id}", headers=_auth_headers(user.id))
    assert r3.status_code == 200
    body = r3.json()
    assert "adherence_pct" in body
    assert "plan_b_active" in body
