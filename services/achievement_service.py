from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import User, WorkoutLog, UserAchievement, ACHIEVEMENT_DEFS, RANK_ORDER, get_rank
from services.user_service import _streak


def check_and_award_achievements(user: User, db: Session) -> list[dict]:
    total_sets = (
        db.query(func.count(WorkoutLog.id))
        .filter(WorkoutLog.user_id == user.id).scalar() or 0
    )
    streak = _streak(user.id, db)
    earned = {a.achievement_code for a in
              db.query(UserAchievement).filter(UserAchievement.user_id == user.id).all()}

    new_ones = []
    reward_xp_total = 0
    reward_mana_total = 0
    for ach in ACHIEVEMENT_DEFS:
        if ach["code"] in earned:
            continue
        unlocked = False
        if ach["condition_sets"]   and total_sets >= ach["condition_sets"]:
            unlocked = True
        if ach["condition_rank"]   and RANK_ORDER.index(user.rank) >= RANK_ORDER.index(ach["condition_rank"]):
            unlocked = True
        if ach["condition_streak"] and streak >= ach["condition_streak"]:
            unlocked = True

        if unlocked:
            try:
                with db.begin_nested():
                    db.add(UserAchievement(user_id=user.id, achievement_code=ach["code"]))
                    db.flush()
                reward_xp_total += ach["reward_xp"]
                reward_mana_total += ach["reward_xp"] // 5
                new_ones.append({
                    "code": ach["code"],
                    "title": ach["title"],
                    "icon": ach["icon"],
                    "reward_xp": ach["reward_xp"],
                })
            except IntegrityError:
                # Another concurrent request unlocked this achievement first.
                continue

    if reward_xp_total or reward_mana_total:
        db.query(User).filter(User.id == user.id).update(
            {
                User.xp: User.xp + reward_xp_total,
                User.mana: User.mana + reward_mana_total,
            },
            synchronize_session=False,
        )
        db.flush()
        fresh_user = db.query(User).filter(User.id == user.id).first()
        if fresh_user:
            fresh_user.rank = get_rank(fresh_user.xp)
            user.xp = fresh_user.xp
            user.mana = fresh_user.mana
            user.rank = fresh_user.rank

    return new_ones
