from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user
from database import get_db
from models import User
from schemas import UserCreate
from services.user_service import _user_dict, get_streak_calendar

router = APIRouter(prefix="/api/users", tags=["users"])


@router.post("")
async def create_user(data: UserCreate, db: Session = Depends(get_db)):
    normalized_email = data.email.lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        return {**_user_dict(existing, db), "access_token": create_access_token(existing.id)}
    user = User(name=data.name, email=normalized_email)
    db.add(user); db.commit(); db.refresh(user)
    return {**_user_dict(user, db), "access_token": create_access_token(user.id)}


@router.get("/{user_id}")
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_dict(user, db)


@router.get("/{user_id}/streak-calendar")
async def get_streak_cal(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    return {"dates": get_streak_calendar(user_id, db)}
