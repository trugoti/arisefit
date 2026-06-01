import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL   = os.getenv("DATABASE_URL",   "mysql+pymysql://root:@localhost/arisefit")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
AUTH_SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "dev-only-change-this-key")
AUTH_TOKEN_TTL_SECONDS = int(os.getenv("AUTH_TOKEN_TTL_SECONDS", "604800"))
AI_MODEL = os.getenv("AI_MODEL", "gemini-1.5-flash")
AI_TIMEOUT_SECONDS = int(os.getenv("AI_TIMEOUT_SECONDS", "8"))
AI_MAX_RETRIES = int(os.getenv("AI_MAX_RETRIES", "1"))
AI_COOLDOWN_SECONDS = int(os.getenv("AI_COOLDOWN_SECONDS", "30"))
AI_RATE_LIMIT_WINDOW_SECONDS = int(os.getenv("AI_RATE_LIMIT_WINDOW_SECONDS", "60"))
AI_RATE_LIMIT_MAX_REQUESTS = int(os.getenv("AI_RATE_LIMIT_MAX_REQUESTS", "5"))
AI_CACHE_TTL_SECONDS = int(os.getenv("AI_CACHE_TTL_SECONDS", "180"))
AI_MAX_SUGGESTION_CHARS = int(os.getenv("AI_MAX_SUGGESTION_CHARS", "450"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:8000,http://127.0.0.1:8000").split(",")
    if origin.strip()
]

engine       = create_engine(DATABASE_URL, pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ─── Seed data ─────────────────────────────────────────────────────────────────
EXERCISE_MUSCLES = {
    "Flexão de Braço": {
        "primary":     ["Peitoral"],
        "secondary":   ["Tríceps", "Deltóide Anterior"],
        "stabilizers": ["Abdômen", "Oblíquos", "Glúteos", "Eretores da Espinha"],
    },
    "Agachamento": {
        "primary":     ["Quadríceps"],
        "secondary":   ["Glúteo Máximo", "Adutor Magno"],
        "stabilizers": ["Eretores da Espinha", "Abdômen", "Oblíquos"],
    },
    "Barra Fixa": {
        "primary":     ["Latíssimo do Dorso"],
        "secondary":   ["Bíceps", "Braquiorradial", "Rombóides", "Deltóide Posterior"],
        "stabilizers": ["Tríceps (cab. longa)", "Core"],
    },
    "Remada invertida (mesa)": {
        "primary":     ["Latíssimo do Dorso"],
        "secondary":   ["Rombóides", "Bíceps", "Deltóide Posterior"],
        "stabilizers": ["Core", "Glúteos", "Eretores da Espinha"],
    },
    "Prancha": {
        "primary":     ["Reto Abdominal"],
        "secondary":   ["Transverso do Abdômen", "Oblíquos"],
        "stabilizers": ["Eretores da Espinha", "Glúteos", "Deltóides"],
    },
    "Mergulho (Dips)": {
        "primary":     ["Tríceps", "Peitoral Inferior"],
        "secondary":   ["Deltóide Anterior", "Peitoral Clavicular"],
        "stabilizers": ["Rombóides", "Trapézio Inferior"],
    },
    "Elevação de Pernas": {
        "primary":     ["Iliopsoas"],
        "secondary":   ["Reto Abdominal"],
        "stabilizers": ["Oblíquos", "Eretores da Espinha"],
    },
}

SEED_EXERCISES = [
    dict(name="Flexão de Braço",    category="push", icon="💪", base_xp=15,
         muscles=EXERCISE_MUSCLES["Flexão de Braço"],
         description="Técnica fundamental de empurrar — peito e tríceps",
         variations=["Flexão no Joelho","Flexão Normal","Flexão Diamante",
                     "Flexão Arqueiro","Flexão com Uma Mão"]),
    dict(name="Agachamento",        category="legs", icon="🦵", base_xp=12,
         muscles=EXERCISE_MUSCLES["Agachamento"],
         description="Técnica de pernas — quadríceps e glúteos",
         variations=["Agachamento Assistido","Agachamento Normal",
                     "Agachamento Búlgaro","Pistol Squat"]),
    dict(name="Barra Fixa",         category="pull", icon="🏋️", base_xp=20,
         muscles=EXERCISE_MUSCLES["Barra Fixa"],
         description="Técnica de puxar — costas e bíceps",
         variations=["Remada Australiana","Barra Assistida",
                     "Barra Supinada","Barra Pronada","Muscle Up"]),
    dict(name="Remada invertida (mesa)", category="pull", icon="🪑", base_xp=14,
         muscles=EXERCISE_MUSCLES["Remada invertida (mesa)"],
         description="Puxada horizontal sem barra alta — mesa, banco ou barra baixa estável",
         variations=["Mesa / bancada estável", "Barra baixa ou escada", "Banco inclinado"]),
    dict(name="Prancha",            category="core", icon="🧘", base_xp=10,
         is_timed=True,
         muscles=EXERCISE_MUSCLES["Prancha"],
         description="Técnica isométrica de core — estabilidade total",
         variations=["Prancha no Joelho","Prancha Normal",
                     "Prancha com Elevação","Prancha Lateral","Dragon Flag"]),
    dict(name="Mergulho (Dips)",    category="push", icon="⬇️", base_xp=18,
         muscles=EXERCISE_MUSCLES["Mergulho (Dips)"],
         description="Técnica de tríceps e peito inferior",
         variations=["Dips no Banco","Dips nas Paralelas",
                     "Dips com Peso","Korean Dips"]),
    dict(name="Elevação de Pernas", category="core", icon="🔥", base_xp=12,
         muscles=EXERCISE_MUSCLES["Elevação de Pernas"],
         description="Técnica de core — abdômen inferior",
         variations=["Knee Raises","Leg Raises","Toes to Bar","Dragon Flag"]),
]

# ─── Mission pool ───────────────────────────────────────────────────────────────
MISSION_POOL = [
    {"code":"sets_5",    "title":"Caçador Ativo",        "icon":"⚡",
     "desc":"Complete 5 séries hoje",            "target":5,   "unit":"sets",   "reward_xp":30,  "reward_mana":10},
    {"code":"sets_10",   "title":"Força Imparável",      "icon":"💪",
     "desc":"Complete 10 séries hoje",           "target":10,  "unit":"sets",   "reward_xp":60,  "reward_mana":20},
    {"code":"sets_15",   "title":"Modo Berserk",         "icon":"🔥",
     "desc":"Complete 15 séries hoje",           "target":15,  "unit":"sets",   "reward_xp":100, "reward_mana":35},
    {"code":"push_3",    "title":"Guerreiro de Empurrar","icon":"🗡️",
     "desc":"3 séries de exercícios push",       "target":3,   "unit":"push",   "reward_xp":40,  "reward_mana":15},
    {"code":"pull_3",    "title":"Mestre da Barra",      "icon":"🏋️",
     "desc":"3 séries de puxar",                 "target":3,   "unit":"pull",   "reward_xp":45,  "reward_mana":15},
    {"code":"variety_3", "title":"Caçador Versátil",     "icon":"🌟",
     "desc":"Treine 3 técnicas diferentes",      "target":3,   "unit":"variety","reward_xp":50,  "reward_mana":15},
    {"code":"core_3",    "title":"Núcleo de Ferro",      "icon":"🧘",
     "desc":"3 séries de core",                  "target":3,   "unit":"core",   "reward_xp":40,  "reward_mana":15},
    {"code":"reps_100",  "title":"Cem Golpes",           "icon":"💯",
     "desc":"Acumule 100 repetições hoje",       "target":100, "unit":"reps",   "reward_xp":80,  "reward_mana":25},
]

# ─── Boss names por rank ────────────────────────────────────────────────────────
BOSS_NAMES = {
    "E-Rank": {"name": "Goblin das Sombras",  "icon": "👺"},
    "D-Rank": {"name": "Lobo Negro",          "icon": "🐺"},
    "C-Rank": {"name": "Guerreiro Esqueleto", "icon": "💀"},
    "B-Rank": {"name": "Dragão Menor",        "icon": "🐉"},
    "A-Rank": {"name": "Demônio de Elite",    "icon": "😈"},
    "S-Rank": {"name": "Monarca das Sombras", "icon": "👑"},
}

# ─── Assessment labels ──────────────────────────────────────────────────────────
EXPERIENCE_LABEL = {
    "never": "Nunca treinou", "occasional": "Treina às vezes",
    "regular": "Treina regularmente (6+ meses)",
}
PUSHUP_LABEL = {"none":"0 flexões","1-5":"1-5 flexões","6-15":"6-15 flexões","16+":"16+ flexões"}
PULLUP_LABEL = {"none":"0 barras","1-3":"1-3 barras","4-10":"4-10 barras","10+":"10+ barras"}
SQUAT_LABEL  = {"less-10":"<10 agachamentos","10-20":"10-20","20+":"20+","pistol":"Pistol Squat"}
GOAL_LABEL   = {"strength":"Ganhar força","skills":"Aprender habilidades",
                "fat-loss":"Perder gordura","health":"Saúde geral"}
INJURY_LABEL = {
    "none":"Nenhuma limitação","shoulder":"Ombro/Cotovelo",
    "knee":"Joelho/Quadril","back":"Coluna/Lombar","multiple":"Múltiplas lesões ou outras",
}
AGE_LABEL = {
    "under-18":"Abaixo de 18 anos","18-29":"18-29 anos",
    "30-44":"30-44 anos","45-59":"45-59 anos","60+":"60 anos ou mais",
}
TRAINING_DAYS_SCHEDULE = {
    "1": ["quarta"],
    "2": ["segunda","quinta"],
    "3": ["segunda","quarta","sexta"],
    "4": ["segunda","terca","quinta","sexta"],
    "5": ["segunda","terca","quarta","quinta","sexta"],
}

# ─── Safety limits por rank ─────────────────────────────────────────────────────
_SAFE_REPS = {"E-Rank":12,"D-Rank":15,"C-Rank":18,"B-Rank":20,"A-Rank":25,"S-Rank":30}
_SAFE_SETS = {"E-Rank":3, "D-Rank":3, "C-Rank":4, "B-Rank":4, "A-Rank":5, "S-Rank":5}
_SAFE_SECS = {"E-Rank":30,"D-Rank":45,"C-Rank":60,"B-Rank":90,"A-Rank":120,"S-Rank":180}
