from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import User
from services.mission_service import get_daily_missions, get_or_create_weekly_boss, try_defeat_boss

router = APIRouter(prefix="/api", tags=["missions"])


@router.get("/missions/{user_id}")
async def get_missions(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    return get_daily_missions(user_id, db)


@router.get("/weekly-boss/{user_id}")
async def get_boss(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    return get_or_create_weekly_boss(user_id, db)


@router.post("/weekly-boss/{user_id}/defeat")
async def defeat_boss(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    return try_defeat_boss(user_id, db)
