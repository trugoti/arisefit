from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime

Base = declarative_base()

# ─── Solo Leveling Hunter Rank System ──────────────────────────────────────────
RANK_CONFIG = {
    "E-Rank": {"min_xp": 0,    "max_xp": 499,     "color": "#9CA3AF", "mana_per_set": 1,  "boss_sets": 15, "boss_bonus_xp": 56},
    "D-Rank": {"min_xp": 500,  "max_xp": 1499,    "color": "#60A5FA", "mana_per_set": 2,  "boss_sets": 20, "boss_bonus_xp": 75},
    "C-Rank": {"min_xp": 1500, "max_xp": 2999,    "color": "#4ADE80", "mana_per_set": 3,  "boss_sets": 25, "boss_bonus_xp": 112},
    "B-Rank": {"min_xp": 3000, "max_xp": 4999,    "color": "#A855F7", "mana_per_set": 5,  "boss_sets": 30, "boss_bonus_xp": 150},
    "A-Rank": {"min_xp": 5000, "max_xp": 7499,    "color": "#F59E0B", "mana_per_set": 7,  "boss_sets": 40, "boss_bonus_xp": 187},
    "S-Rank": {"min_xp": 7500, "max_xp": 9999999, "color": "#EF4444", "mana_per_set": 10, "boss_sets": 50, "boss_bonus_xp": 225},
}

RANK_ORDER = list(RANK_CONFIG.keys())

# Achievement definitions — checked automatically after each set
ACHIEVEMENT_DEFS = [
    {"code": "first_set",   "title": "Primeiro Despertar",   "icon": "⚡",
     "description": "Complete sua primeira série",              "reward_xp": 32,  "condition_sets": 1,    "condition_rank": None,    "condition_streak": None},
    {"code": "sets_10",     "title": "Recruta das Sombras",   "icon": "🗡️",
     "description": "Complete 10 séries ao total",              "reward_xp": 65,  "condition_sets": 10,   "condition_rank": None,    "condition_streak": None},
    {"code": "sets_50",     "title": "Soldado das Trevas",    "icon": "⚔️",
     "description": "Complete 50 séries ao total",              "reward_xp": 162, "condition_sets": 50,   "condition_rank": None,    "condition_streak": None},
    {"code": "sets_100",    "title": "Elite Hunter",          "icon": "🏆",
     "description": "Complete 100 séries ao total",             "reward_xp": 325, "condition_sets": 100,  "condition_rank": None,    "condition_streak": None},
    {"code": "rank_up",     "title": "Ascensão",              "icon": "🌟",
     "description": "Alcance um novo rank pela primeira vez",   "reward_xp": 97,  "condition_sets": None, "condition_rank": "D-Rank","condition_streak": None},
    {"code": "streak_3",    "title": "Perseverança",          "icon": "🔥",
     "description": "Treine 3 dias seguidos",                   "reward_xp": 130, "condition_sets": None, "condition_rank": None,    "condition_streak": 3},
    {"code": "streak_7",    "title": "Caçador Lendário",      "icon": "💎",
     "description": "Treine 7 dias seguidos",                   "reward_xp": 325, "condition_sets": None, "condition_rank": None,    "condition_streak": 7},
    {"code": "b_rank",      "title": "Hunter de Elite",       "icon": "🔮",
     "description": "Alcance o B-Rank",                         "reward_xp": 195, "condition_sets": None, "condition_rank": "B-Rank","condition_streak": None},
    {"code": "s_rank",      "title": "ARISE",                 "icon": "👑",
     "description": "Alcance o lendário S-Rank",                "reward_xp": 650, "condition_sets": None, "condition_rank": "S-Rank","condition_streak": None},
]


def get_rank(xp: int) -> str:
    for rank in reversed(RANK_ORDER):
        if xp >= RANK_CONFIG[rank]["min_xp"]:
            return rank
    return "E-Rank"


def get_next_rank(current_rank: str) -> str | None:
    idx = RANK_ORDER.index(current_rank)
    return RANK_ORDER[idx + 1] if idx + 1 < len(RANK_ORDER) else None


class User(Base):
    __tablename__ = "users"

    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String(100), nullable=False)
    email      = Column(String(200), unique=True, nullable=False)
    xp         = Column(Integer, default=0)
    mana       = Column(Integer, default=0)   # Cristais de Mana
    rank       = Column(String(50), default="E-Rank")
    weight_kg  = Column(Float, nullable=True)
    height_cm  = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    logs          = relationship("WorkoutLog",      back_populates="user")
    assessment    = relationship("AssessmentResult", back_populates="user", uselist=False)
    weekly_plans  = relationship("WeeklyPlan",      back_populates="user",
                                 order_by="WeeklyPlan.generated_at.desc()")
    achievements  = relationship("UserAchievement", back_populates="user")
    weekly_bosses = relationship("WeeklyBoss",      back_populates="user")


class Exercise(Base):
    __tablename__ = "exercises"

    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String(200), nullable=False)
    category    = Column(String(50))
    description = Column(Text)
    icon        = Column(String(10), default="💪")
    base_xp     = Column(Integer, default=10)
    is_timed    = Column(Boolean, default=False)
    muscles     = Column(JSON, nullable=True)
    variations  = Column(JSON)

    logs = relationship("WorkoutLog", back_populates="exercise")


class WorkoutLog(Base):
    __tablename__ = "workout_logs"

    id             = Column(Integer, primary_key=True, index=True)
    user_id        = Column(Integer, ForeignKey("users.id"), nullable=False)
    exercise_id    = Column(Integer, ForeignKey("exercises.id"), nullable=False)
    variation_used = Column(String(200))
    reps           = Column(Integer, default=0)
    set_number     = Column(Integer, default=1)
    xp_earned      = Column(Integer, default=0)
    mana_earned    = Column(Integer, default=0)
    difficulty     = Column(String(10), nullable=True)   # "facil" | "ok" | "pesado"
    rpe            = Column(Integer, nullable=True)      # 1..10
    pain_area      = Column(String(50), nullable=True)   # none|shoulder|knee|back|other
    technique_ok   = Column(Boolean, nullable=True)      # self-reported technique quality
    logged_at      = Column(DateTime, default=datetime.utcnow)

    user     = relationship("User",     back_populates="logs")
    exercise = relationship("Exercise", back_populates="logs")


class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id                  = Column(Integer, primary_key=True, index=True)
    user_id             = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    answers             = Column(JSON)
    recommended_rank    = Column(String(50))
    starting_variations = Column(JSON)
    coach_message       = Column(Text)
    completed_at        = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="assessment")


class WeeklyPlan(Base):
    __tablename__ = "weekly_plans"

    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    week_start   = Column(String(10))
    plan_data    = Column(JSON)
    generated_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="weekly_plans")


class UserAchievement(Base):
    __tablename__ = "user_achievements"
    __table_args__ = (
        UniqueConstraint("user_id", "achievement_code", name="uq_user_achievement_code"),
    )

    id               = Column(Integer, primary_key=True, index=True)
    user_id          = Column(Integer, ForeignKey("users.id"), nullable=False)
    achievement_code = Column(String(50), nullable=False)
    unlocked_at      = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="achievements")


class WeeklyBoss(Base):
    __tablename__ = "weekly_boss"
    __table_args__ = (
        UniqueConstraint("user_id", "week_start", name="uq_weekly_boss_user_week"),
    )

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"), nullable=False)
    week_start  = Column(String(10), nullable=False)
    boss_name   = Column(String(100))
    boss_icon   = Column(String(10))
    target_sets = Column(Integer, nullable=False)
    bonus_xp    = Column(Integer, default=0)
    defeated    = Column(Boolean, default=False)
    defeated_at = Column(DateTime, nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="weekly_bosses")


class BodyCheckin(Base):
    __tablename__ = "body_checkins"
    __table_args__ = (
        UniqueConstraint("user_id", "week_start", name="uq_body_checkin_user_week"),
    )

    id            = Column(Integer, primary_key=True, index=True)
    user_id       = Column(Integer, ForeignKey("users.id"), nullable=False)
    week_start    = Column(String(10), nullable=False)
    weight_kg     = Column(Float, nullable=True)
    waist_cm      = Column(Float, nullable=True)
    energy_level  = Column(Integer, nullable=True)  # 1..10
    sleep_quality = Column(Integer, nullable=True)  # 1..10
    pain_level    = Column(Integer, nullable=True)  # 1..10
    photo_front   = Column(String(500), nullable=True)
    photo_side    = Column(String(500), nullable=True)
    notes         = Column(Text, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)


class RecoveryLog(Base):
    __tablename__ = "recovery_logs"
    __table_args__ = (
        UniqueConstraint("user_id", "day_key", name="uq_recovery_user_day"),
    )

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"), nullable=False)
    day_key     = Column(String(10), nullable=False)  # yyyy-mm-dd
    soreness    = Column(Integer, nullable=False)     # 1..10
    readiness   = Column(Integer, nullable=False)     # 1..10
    pain_area   = Column(String(50), nullable=True)
    recommendation = Column(String(50), nullable=False, default="normal")
    created_at  = Column(DateTime, default=datetime.utcnow)


class HabitLog(Base):
    __tablename__ = "habit_logs"
    __table_args__ = (
        UniqueConstraint("user_id", "day_key", name="uq_habit_user_day"),
    )

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"), nullable=False)
    day_key     = Column(String(10), nullable=False)  # yyyy-mm-dd
    protein_g   = Column(Integer, nullable=True)
    water_ml    = Column(Integer, nullable=True)
    sleep_hours = Column(Float, nullable=True)
    steps       = Column(Integer, nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)


class ExerciseProgression(Base):
    __tablename__ = "exercise_progression"
    __table_args__ = (
        UniqueConstraint("user_id", "exercise_id", "variation", name="uq_progression_user_ex_var"),
    )

    id               = Column(Integer, primary_key=True, index=True)
    user_id          = Column(Integer, ForeignKey("users.id"), nullable=False)
    exercise_id      = Column(Integer, ForeignKey("exercises.id"), nullable=False)
    variation        = Column(String(200), nullable=False)
    good_sessions    = Column(Integer, default=0)
    total_sessions   = Column(Integer, default=0)
    recommend_next   = Column(Boolean, default=False)
    last_recalculated_at = Column(DateTime, default=datetime.utcnow)


class AdaptiveWeeklyGoal(Base):
    __tablename__ = "adaptive_weekly_goals"
    __table_args__ = (
        UniqueConstraint("user_id", "week_start", name="uq_adaptive_goal_user_week"),
    )

    id            = Column(Integer, primary_key=True, index=True)
    user_id       = Column(Integer, ForeignKey("users.id"), nullable=False)
    week_start    = Column(String(10), nullable=False)
    target_sets   = Column(Integer, nullable=False, default=0)
    completed_sets = Column(Integer, nullable=False, default=0)
    adherence_pct = Column(Integer, nullable=False, default=0)
    plan_b_active = Column(Boolean, default=False)
    plan_b_note   = Column(String(255), nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)


Index("ix_workout_logs_user_logged_at", WorkoutLog.user_id, WorkoutLog.logged_at)
