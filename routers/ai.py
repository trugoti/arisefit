from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import User
from services.ai_service import analyze_progressive_overload, check_ai_rate_limit, clear_ai_cache

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/analyze/{user_id}")
async def ai_analyze(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    retry_after = check_ai_rate_limit(user_id)
    if retry_after > 0:
        raise HTTPException(
            status_code=429,
            detail=f"AI rate limit exceeded. Try again in {retry_after}s.",
        )
    return analyze_progressive_overload(user_id, db)


@router.post("/cache/clear")
async def ai_cache_clear(
    current_user: User = Depends(get_current_user),
):
    clear_ai_cache(current_user.id)
    return {"ok": True}
