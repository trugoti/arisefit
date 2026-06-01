from collections.abc import Generator
import os
import tempfile

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from database import get_db
from models import Base
from routers import achievements, ai, missions, users, weekly_plan, wellness, workout


@pytest.fixture()
def testing_session_local() -> Generator[sessionmaker, None, None]:
    fd, db_path = tempfile.mkstemp(prefix="arisefit-tests-", suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite+pysqlite:///{db_path}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    try:
        yield TestingSessionLocal
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)


@pytest.fixture()
def db_session(testing_session_local: sessionmaker) -> Generator[Session, None, None]:
    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def app(testing_session_local: sessionmaker) -> FastAPI:
    app = FastAPI()
    app.include_router(users.router)
    app.include_router(workout.router)
    app.include_router(ai.router)
    app.include_router(missions.router)
    app.include_router(achievements.router)
    app.include_router(weekly_plan.router)
    app.include_router(wellness.router)

    def _override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    return app


@pytest.fixture()
def client(app: FastAPI) -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client
