from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import User

router = APIRouter(prefix="/api/leaderboard", tags=["leaderboard"])


@router.get("")
async def get_leaderboard(
    user_id: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if user_id and current_user.id != user_id:
        user_id = current_user.id
    top = db.query(User).order_by(User.xp.desc()).limit(10).all()
    board = [
        {"position": i + 1, "name": u.name, "xp": u.xp,
         "rank": u.rank, "mana": u.mana, "is_me": u.id == user_id}
        for i, u in enumerate(top)
    ]

    me_pos = None
    if user_id and not any(e["is_me"] for e in board):
        my_xp  = db.query(User.xp).filter(User.id == user_id).scalar() or 0
        above  = db.query(User).filter(User.xp > my_xp).count()
        me_pos = above + 1

    return {"board": board, "my_position": me_pos}
