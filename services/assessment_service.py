import json
import re

from models import Exercise, RANK_CONFIG

NO_BAR_PULL_EXERCISE = "Remada invertida (mesa)"
BAR_PULL_EXERCISES = frozenset({"Barra Fixa"})
from config import (
    GEMINI_API_KEY, TRAINING_DAYS_SCHEDULE,
    EXPERIENCE_LABEL, PUSHUP_LABEL, PULLUP_LABEL, SQUAT_LABEL,
    GOAL_LABEL, INJURY_LABEL, AGE_LABEL, _SAFE_REPS, _SAFE_SETS, _SAFE_SECS,
)

try:
    import google.generativeai as genai
    if GEMINI_API_KEY:
        genai.configure(api_key=GEMINI_API_KEY)
except ImportError:
    genai = None  # type: ignore


_PERIODIZATION_TEMPLATE = {
    1: {"phase_code": "base", "phase_label": "Semana 1 · Base", "sets_factor": 1.0, "reps_factor": 1.0},
    2: {"phase_code": "build_1", "phase_label": "Semana 2 · Progressão", "sets_factor": 1.1, "reps_factor": 1.05},
    3: {"phase_code": "build_2", "phase_label": "Semana 3 · Progressão Alta", "sets_factor": 1.2, "reps_factor": 1.1},
    4: {"phase_code": "deload", "phase_label": "Semana 4 · Deload", "sets_factor": 0.75, "reps_factor": 0.8},
}


def _build_periodization_profile(week_index: int) -> dict:
    cycle_week = ((max(1, week_index) - 1) % 4) + 1
    profile = dict(_PERIODIZATION_TEMPLATE[cycle_week])
    profile["week_index"] = max(1, week_index)
    profile["cycle_week"] = cycle_week
    return profile


def _apply_periodization(plan_data: dict, rank: str, profile: dict, timed_ids: set | None = None) -> dict:
    timed_ids = timed_ids or set()
    max_sets = _SAFE_SETS.get(rank, 3)
    max_reps = _SAFE_REPS.get(rank, 12)
    max_secs = _SAFE_SECS.get(rank, 45)
    min_deload_sets = 1

    for sess in plan_data.get("sessions", []):
        for ex in sess.get("exercises", []):
            is_timed = ex.get("exercise_id") in timed_ids
            base_sets = int(ex.get("sets", max_sets))
            base_target = int(ex.get("target_reps", 30 if is_timed else 10))

            scaled_sets = int(round(base_sets * profile["sets_factor"]))
            scaled_target = int(round(base_target * profile["reps_factor"]))
            ex["sets"] = max(min_deload_sets, min(max_sets, max(1, scaled_sets)))
            if is_timed:
                ex["target_reps"] = max(10, min(max_secs, max(10, scaled_target)))
            else:
                ex["target_reps"] = max(3, min(max_reps, max(3, scaled_target)))

    plan_data["periodization"] = {
        "week_index": profile["week_index"],
        "cycle_week": profile["cycle_week"],
        "phase_code": profile["phase_code"],
        "phase_label": profile["phase_label"],
    }
    return plan_data


def _determine_rank_from_answers(answers: dict) -> tuple[str, int]:
    score = 0
    score += {"never":0,"occasional":1,"regular":2}.get(answers.get("experience","never"),0)
    score += {"none":0,"1-5":1,"6-15":2,"16+":3}.get(answers.get("pushups","none"),0)
    score += {"none":0,"1-3":1,"4-10":2,"10+":3}.get(answers.get("pullups","none"),0)
    score += {"less-10":0,"10-20":1,"20+":2,"pistol":3}.get(answers.get("squats","less-10"),0)
    if score <= 1: return "E-Rank", RANK_CONFIG["E-Rank"]["min_xp"]
    if score <= 3: return "D-Rank", RANK_CONFIG["D-Rank"]["min_xp"]
    if score <= 5: return "C-Rank", RANK_CONFIG["C-Rank"]["min_xp"]
    if score <= 7: return "B-Rank", RANK_CONFIG["B-Rank"]["min_xp"]
    return "A-Rank", RANK_CONFIG["A-Rank"]["min_xp"]


def _get_schedule(answers: dict) -> list:
    days_raw = answers.get("training_days", "3")
    if isinstance(days_raw, list):
        return days_raw
    return TRAINING_DAYS_SCHEDULE.get(str(days_raw), ["segunda", "quarta", "sexta"])


def _apply_schedule(plan_data: dict, schedule: list) -> dict:
    """Force session days to match the user's selection — AI can't override this."""
    sessions = plan_data.get("sessions", [])
    for i, sess in enumerate(sessions):
        if i < len(schedule):
            sess["day"] = schedule[i]
    plan_data["sessions"] = sessions[:len(schedule)]
    return plan_data


def _user_has_pullup_bar(answers: dict | None) -> bool:
    """Resposta pullups \"none\" no teste = sem acesso confiável a barra alta; plano evita Barra Fixa."""
    if not answers:
        return True
    return answers.get("pullups", "none") != "none"


def _pull_exercises_for_plan(exercises: list[Exercise], answers: dict | None) -> list[Exercise]:
    pulls = [ex for ex in exercises if getattr(ex, "category", None) == "pull"]
    if not pulls:
        return []
    if _user_has_pullup_bar(answers):
        return pulls
    no_bar = [ex for ex in pulls if ex.name not in BAR_PULL_EXERCISES]
    return no_bar if no_bar else pulls


def _substitute_no_pullup_bar(plan: dict, exercises: list[Exercise], answers: dict | None) -> dict:
    """Troca Barra Fixa por puxada sem barra alta quando o perfil indica 0 barras no assessment."""
    if _user_has_pullup_bar(answers):
        return plan
    by_id = {ex.id: ex for ex in exercises}
    fallback = next((ex for ex in exercises if ex.name == NO_BAR_PULL_EXERCISE), None)
    if not fallback:
        return plan
    vars_fb = list(fallback.variations or ["Mesa / bancada estável"])
    for sess in plan.get("sessions", []):
        for ex in sess.get("exercises", []):
            oid = ex.get("exercise_id")
            ob = by_id.get(oid)
            if not ob or ob.name not in BAR_PULL_EXERCISES:
                continue
            ex["exercise_id"] = fallback.id
            ex["name"] = fallback.name
            v = ex.get("variation")
            ex["variation"] = v if v in vars_fb else vars_fb[0]
    return plan


def _validate_plan(plan: dict, rank: str, valid_ids: set, timed_ids: set = None) -> dict:
    max_r = _SAFE_REPS.get(rank, 15)
    max_s = _SAFE_SETS.get(rank, 3)
    timed_ids = timed_ids or set()
    cleaned = []
    for sess in plan.get("sessions", []):
        valid_exs = []
        for ex in sess.get("exercises", [])[:5]:
            if valid_ids and ex.get("exercise_id") not in valid_ids:
                continue
            is_timed  = ex.get("exercise_id") in timed_ids
            max_target = _SAFE_SECS.get(rank, 45) if is_timed else max_r
            min_target = 10 if is_timed else 3
            ex["sets"]        = max(1, min(int(ex.get("sets", max_s)), max_s))
            ex["target_reps"] = max(min_target, min(int(ex.get("target_reps", 30 if is_timed else 10)), max_target))
            valid_exs.append(ex)
        if valid_exs:
            sess["exercises"] = valid_exs
            cleaned.append(sess)
    plan["sessions"] = cleaned
    return plan


def _fallback_plan(rank: str, exercises: list[Exercise], training_days = "3", answers: dict | None = None) -> dict:
    if not exercises:
        return {"sessions": []}
    if isinstance(training_days, list):
        days = training_days
    else:
        days = TRAINING_DAYS_SCHEDULE.get(str(training_days), ["segunda","quarta","sexta"])
    vi_map = {"E-Rank":0,"D-Rank":1,"C-Rank":2,"B-Rank":2,"A-Rank":3,"S-Rank":4}
    vi     = vi_map.get(rank, 0)
    max_r  = min(10, _SAFE_REPS.get(rank, 10))
    max_s  = _SAFE_SETS.get(rank, 3)

    def pick(ex: Exercise) -> dict:
        var = ex.variations[min(vi, len(ex.variations) - 1)]
        target = _SAFE_SECS.get(rank, 30) if getattr(ex, "is_timed", False) else max_r
        return {"exercise_id": ex.id, "name": ex.name,
                "variation": var, "sets": max_s, "target_reps": target}

    by_cat: dict = {}
    for ex in exercises:
        by_cat.setdefault(ex.category, []).append(ex)

    push = by_cat.get("push", exercises[:1])
    pull_pool = _pull_exercises_for_plan(exercises, answers)
    pull = pull_pool[:1] if pull_pool else by_cat.get("pull", exercises[:1])
    legs = by_cat.get("legs", exercises[:1])
    core = by_cat.get("core", exercises[:1])

    focus_rotation = [
        ("Empurrar + Core",  [push[0], push[1] if len(push) > 1 else push[0], core[0]]),
        ("Puxar + Pernas",   [pull[0], legs[0], core[0]]),
        ("Corpo Completo",   [push[0], pull[0], legs[0], core[0]]),
        ("Pernas + Core",    [legs[0], core[0], core[1] if len(core) > 1 else core[0]]),
        ("Empurrar + Puxar", [push[0], push[1] if len(push) > 1 else push[0], pull[0]]),
    ]
    sessions = []
    for i, day in enumerate(days):
        focus, exs = focus_rotation[i % len(focus_rotation)]
        sessions.append({"day": day, "focus": focus, "exercises": [pick(e) for e in exs]})
    return {"sessions": sessions}


def _call_gemini_assessment(user, answers: dict, exercises: list[Exercise]) -> dict | None:
    if not GEMINI_API_KEY or genai is None:
        return None

    ex_text = "\n".join(
        f"  ID {ex.id} – {ex.name} ({ex.category}): {', '.join(ex.variations)}"
        for ex in exercises
    )
    injury   = answers.get("injuries", "none")
    age      = answers.get("age_range", "18-29")
    days_raw = answers.get("training_days", "3")
    if isinstance(days_raw, list):
        schedule = days_raw
        days_key = str(len(days_raw))
    else:
        days_key = str(days_raw)
        schedule = TRAINING_DAYS_SCHEDULE.get(days_key, ["segunda","quarta","sexta"])

    rank_hint, xp_hint = _determine_rank_from_answers(answers)
    max_reps = _SAFE_REPS.get(rank_hint, 12)
    max_sets = _SAFE_SETS.get(rank_hint, 3)

    bar_rule = (
        "O atleta NÃO tem barra fixa (0 barras no teste). PROIBIDO usar o exercício \"Barra Fixa\". "
        f"Para categoria pull use apenas \"{NO_BAR_PULL_EXERCISE}\" (IDs da lista)."
        if not _user_has_pullup_bar(answers)
        else "Pode usar Barra Fixa ou outras técnicas de pull da lista, respeitando o nível de barra do atleta."
    )

    injury_rule = {
        "none":     "Sem restrições de lesão.",
        "shoulder": "PROIBIDO: Flexão de Braço, Mergulho (Dips), Barra Fixa. Foco em pernas e core.",
        "knee":     "PROIBIDO: Agachamento, Pistol Squat. Foco em upper body e core.",
        "back":     "PROIBIDO: Elevação de Pernas pesada, Dragon Flag. Variações suaves de core apenas.",
        "multiple": "Apenas variações nível 1, máximo 2 séries, foco em mobilidade.",
    }.get(injury, "Sem restrições.")

    age_rule = {
        "under-18": "Menor de 18: foco em técnica, sem variações avançadas, máximo 3 séries.",
        "18-29":    "Adulto jovem: progressão normal.",
        "30-44":    "Adulto: progressão normal, enfatize aquecimento.",
        "45-59":    "Meia-idade: reduza volume 20%, priorize mobilidade.",
        "60+":      "Sênior: apenas variações básicas (índice 0), máximo 2 séries.",
    }.get(age, "Progressão normal.")

    weight = answers.get("weight_kg")
    height = answers.get("height_cm")
    bio_line = ""
    if weight and height:
        bmi = float(weight) / ((float(height) / 100) ** 2)
        bio_line = f"Peso: {weight}kg | Altura: {height}cm | IMC: {bmi:.1f}"
    elif weight:
        bio_line = f"Peso: {weight}kg"
    elif height:
        bio_line = f"Altura: {height}cm"

    prompt = f"""Você é um coach expert em calistenia e saúde. Crie um plano SEGURO e personalizado.

PERFIL: {user.name} | Experiência: {EXPERIENCE_LABEL.get(answers.get('experience','never'))}
{bio_line}
Flexões: {PUSHUP_LABEL.get(answers.get('pushups','none'))} | Barra: {PULLUP_LABEL.get(answers.get('pullups','none'))}
Agachamentos: {SQUAT_LABEL.get(answers.get('squats','less-10'))} | Objetivo: {GOAL_LABEL.get(answers.get('goal','health'))}
Idade: {AGE_LABEL.get(age,age)} | Limitações: {INJURY_LABEL.get(injury,injury)}
Dias/semana: {days_key} ({', '.join(schedule)}) | Rank estimado: {rank_hint}

⚠️ REGRAS OBRIGATÓRIAS:
1. LESÃO: {injury_rule}
2. IDADE: {age_rule}
3. Para {rank_hint}: apenas primeiras 2 variações de cada exercício
4. Máximo {max_sets} séries e {max_reps} reps por exercício
5. EXATAMENTE {days_key} sessão(ões) nos dias: {', '.join(schedule)}
6. Máximo 4 exercícios por sessão
7. EQUIPAMENTO PUXADA / BARRA: {bar_rule}

Técnicas (use IDs exatos):
{ex_text}

Responda SOMENTE JSON:
{{"coach_message":"2-3 frases motivacionais em português","recommended_rank":"{rank_hint}","xp_start":{xp_hint},"starting_variations":{{"Flexão de Braço":"var","Agachamento":"var","Barra Fixa":"var","Prancha":"var","Mergulho (Dips)":"var","Elevação de Pernas":"var"}},"sessions":[{{"day":"{schedule[0]}","focus":"Empurrar + Core","exercises":[{{"exercise_id":1,"name":"Flexão de Braço","variation":"Flexão Normal","sets":{max_sets},"target_reps":10}}]}}]}}"""

    try:
        model = genai.GenerativeModel("gemini-1.5-flash")
        resp  = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(response_mime_type="application/json"),
        )
        raw = re.sub(r"^```(?:json)?\s*", "", resp.text.strip())
        raw = re.sub(r"\s*```$", "", raw)
        return json.loads(raw)
    except Exception:
        return None
