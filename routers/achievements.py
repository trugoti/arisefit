from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import ACHIEVEMENT_DEFS, User, UserAchievement

router = APIRouter(prefix="/api/achievements", tags=["achievements"])


@router.get("/{user_id}")
async def get_achievements(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    earned = {
        a.achievement_code: a.unlocked_at
        for a in db.query(UserAchievement).filter(UserAchievement.user_id == user_id).all()
    }
    return [
        {
            **ach,
            "unlocked":    ach["code"] in earned,
            "unlocked_at": earned[ach["code"]].isoformat() if ach["code"] in earned else None,
        }
        for ach in ACHIEVEMENT_DEFS
    ]
