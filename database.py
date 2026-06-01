from config import SessionLocal, SEED_EXERCISES


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_exercises(db) -> None:
    from models import Exercise

    existing_names = {row[0] for row in db.query(Exercise.name).all()}
    added = False
    for data in SEED_EXERCISES:
        if data["name"] in existing_names:
            continue
        db.add(Exercise(**data))
        existing_names.add(data["name"])
        added = True
    if added:
        db.commit()
