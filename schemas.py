from pydantic import BaseModel, EmailStr, StringConstraints, conint
from typing import Literal
from typing_extensions import Annotated


class UserCreate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
    email: EmailStr


class WorkoutLogCreate(BaseModel):
    user_id: int
    exercise_id: int
    reps: conint(ge=1, le=1000)
    variation_used: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    set_number: conint(ge=1, le=100)


class AssessmentSubmit(BaseModel):
    user_id: int
    answers: dict


class DifficultySave(BaseModel):
    difficulty: Literal["facil", "ok", "pesado"]
    rpe: conint(ge=1, le=10) | None = None
    pain_area: Literal["none", "shoulder", "knee", "back", "other"] | None = None
    technique_ok: bool | None = None


class BodyCheckinCreate(BaseModel):
    weight_kg: float | None = None
    waist_cm: float | None = None
    energy_level: conint(ge=1, le=10) | None = None
    sleep_quality: conint(ge=1, le=10) | None = None
    pain_level: conint(ge=1, le=10) | None = None
    photo_front: Annotated[str, StringConstraints(max_length=500)] | None = None
    photo_side: Annotated[str, StringConstraints(max_length=500)] | None = None
    notes: Annotated[str, StringConstraints(max_length=1500)] | None = None


class RecoveryLogCreate(BaseModel):
    soreness: conint(ge=1, le=10)
    readiness: conint(ge=1, le=10)
    pain_area: Literal["none", "shoulder", "knee", "back", "other"] | None = None


class HabitLogCreate(BaseModel):
    protein_g: conint(ge=0, le=500) | None = None
    water_ml: conint(ge=0, le=10000) | None = None
    sleep_hours: float | None = None
    steps: conint(ge=0, le=100000) | None = None
