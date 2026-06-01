import json
import logging
import math
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from sqlalchemy import func
from sqlalchemy.orm import Session

from models import User, WorkoutLog, Exercise
from config import (
    AI_CACHE_TTL_SECONDS,
    AI_COOLDOWN_SECONDS,
    AI_MAX_RETRIES,
    AI_MAX_SUGGESTION_CHARS,
    AI_MODEL,
    AI_RATE_LIMIT_MAX_REQUESTS,
    AI_RATE_LIMIT_WINDOW_SECONDS,
    AI_TIMEOUT_SECONDS,
    GEMINI_API_KEY,
)

try:
    import google.generativeai as genai
    if GEMINI_API_KEY:
        genai.configure(api_key=GEMINI_API_KEY)
except ImportError:
    genai = None  # type: ignore

logger = logging.getLogger("arisefit.ai")
_LOCK = threading.Lock()
_LAST_REQUEST_AT: dict[int, float] = {}
_REQUEST_HISTORY: dict[int, list[float]] = {}
_CACHE: dict[int, tuple[float, str]] = {}


def _sanitize_text(value: str, max_len: int = 120) -> str:
    text = re.sub(r"[\r\n\t]+", " ", value or "").strip()
    text = re.sub(r"[^\w\s\-\(\)\+\.:,/%]", "", text, flags=re.UNICODE)
    return text[:max_len]


def _safe_suggestion(text: str, fallback: str) -> str:
    cleaned = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F]+", " ", (text or "")).strip()
    if not cleaned:
        return fallback
    return cleaned[:AI_MAX_SUGGESTION_CHARS]


def check_ai_rate_limit(user_id: int) -> int:
    now = time.time()
    with _LOCK:
        last = _LAST_REQUEST_AT.get(user_id, 0.0)
        if AI_COOLDOWN_SECONDS > 0 and (now - last) < AI_COOLDOWN_SECONDS:
            return max(1, math.ceil(AI_COOLDOWN_SECONDS - (now - last)))

        history = _REQUEST_HISTORY.get(user_id, [])
        window_start = now - AI_RATE_LIMIT_WINDOW_SECONDS
        history = [ts for ts in history if ts >= window_start]
        if len(history) >= AI_RATE_LIMIT_MAX_REQUESTS:
            return max(1, math.ceil(history[0] + AI_RATE_LIMIT_WINDOW_SECONDS - now))

        history.append(now)
        _REQUEST_HISTORY[user_id] = history
        _LAST_REQUEST_AT[user_id] = now
    return 0


def _get_cached(user_id: int) -> str | None:
    if AI_CACHE_TTL_SECONDS <= 0:
        return None
    now = time.time()
    with _LOCK:
        item = _CACHE.get(user_id)
        if not item:
            return None
        ts, suggestion = item
        if now - ts > AI_CACHE_TTL_SECONDS:
            _CACHE.pop(user_id, None)
            return None
        return suggestion


def _set_cache(user_id: int, suggestion: str) -> None:
    if AI_CACHE_TTL_SECONDS <= 0:
        return
    with _LOCK:
        _CACHE[user_id] = (time.time(), suggestion)


def clear_ai_cache(user_id: int | None = None) -> None:
    with _LOCK:
        if user_id is None:
            _CACHE.clear()
        else:
            _CACHE.pop(user_id, None)


def _generate_with_timeout(model, prompt: str) -> str:
    with ThreadPoolExecutor(max_workers=1) as executor:
        future = executor.submit(model.generate_content, prompt)
        response = future.result(timeout=AI_TIMEOUT_SECONDS)
    return getattr(response, "text", "") or ""


def _generate_with_retry(prompt: str) -> str:
    model = genai.GenerativeModel(AI_MODEL)
    last_error: Exception | None = None
    attempts = max(1, AI_MAX_RETRIES + 1)
    for attempt in range(1, attempts + 1):
        try:
            return _generate_with_timeout(model, prompt)
        except TimeoutError as exc:
            last_error = exc
            logger.warning("ai_timeout user_attempt=%s/%s", attempt, attempts)
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            logger.warning("ai_provider_error attempt=%s/%s err=%s", attempt, attempts, type(exc).__name__)
        time.sleep(min(0.6 * attempt, 1.5))
    raise RuntimeError("AI provider failed") from last_error


def analyze_progressive_overload(user_id: int, db: Session) -> dict:
    started_at = time.time()
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return {"suggestion": "[SISTEMA] Caçador não encontrado. 💎"}

    rows = (
        db.query(WorkoutLog, Exercise)
        .join(Exercise, WorkoutLog.exercise_id == Exercise.id)
        .filter(WorkoutLog.user_id == user_id)
        .order_by(WorkoutLog.logged_at.desc())
        .limit(15).all()
    )
    if not rows:
        return {"suggestion": "[SISTEMA] Complete suas primeiras missões para ativar a análise! 💎"}

    # Inclui feedback de dificuldade para o AI ajustar melhor a progressão
    summary = []
    diff_counts: dict[str, int] = {}
    for r in rows:
        d = r.WorkoutLog.difficulty
        if d:
            diff_counts[d] = diff_counts.get(d, 0) + 1
        ex_name = _sanitize_text(r.Exercise.name, 80)
        variation = _sanitize_text(r.WorkoutLog.variation_used, 80)
        line = f"- {ex_name} ({variation}): {r.WorkoutLog.reps} reps"
        if d:
            line += f" [{d}]"
        summary.append(line)

    diff_summary = ""
    if diff_counts:
        parts = [f"{v}x {k}" for k, v in diff_counts.items()]
        diff_summary = f"\nFeedback de dificuldade: {', '.join(parts)}."

    var_ctx = {
        _sanitize_text(r.Exercise.name, 80): [_sanitize_text(v, 80) for v in (r.Exercise.variations or [])]
        for r in rows
    }
    hunter_name = _sanitize_text(user.name, 60)

    prompt = (
        f"Você é o Sistema de um Caçador de calistenia. Analise o Hunter '{hunter_name}' "
        f"(Rank: {user.rank}, XP: {user.xp}):\n\n"
        f"Missões recentes:\n" + "\n".join(summary) + diff_summary + "\n\n"
        f"Progressões disponíveis:\n{json.dumps(var_ctx, ensure_ascii=False, indent=2)}\n\n"
        f"Aplique Sobrecarga Progressiva SEGURA: máximo +2 reps OU +1 série por semana, nunca ambos. "
        f"Só sugira próxima variação quando o caçador dominar a atual (3 séries com boa forma). "
        f"Em estilo Solo Leveling, responda em português motivador, máximo 3 frases, com emojis."
    )

    cached = _get_cached(user_id)
    if cached:
        return {"suggestion": cached, "cached": True, "fallback_used": False}

    if not GEMINI_API_KEY or genai is None:
        suggestion = (
            f"[SISTEMA] Hunter {hunter_name} — rank {user.rank}. "
            f"Configure GEMINI_API_KEY para análises da IA. 💎"
        )
        return {"suggestion": suggestion, "cached": False, "fallback_used": True}

    fallback = f"[SISTEMA] Hunter {hunter_name} — rank {user.rank}. Continue sua ascensão! 💎"
    try:
        text = _generate_with_retry(prompt)
        suggestion = _safe_suggestion(text, fallback)
        _set_cache(user_id, suggestion)
        logger.info(
            "ai_ok user_id=%s latency_ms=%s cached=false",
            user_id,
            int((time.time() - started_at) * 1000),
        )
        return {"suggestion": suggestion, "cached": False, "fallback_used": False}
    except Exception as exc:  # noqa: BLE001
        logger.warning(
            "ai_fallback user_id=%s reason=%s latency_ms=%s",
            user_id,
            type(exc).__name__,
            int((time.time() - started_at) * 1000),
        )
        return {"suggestion": fallback, "cached": False, "fallback_used": True}
