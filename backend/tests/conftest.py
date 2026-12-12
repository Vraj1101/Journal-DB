import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.database import SessionLocal


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def db_session():
    session = SessionLocal()
    yield session
    session.close()


@pytest.fixture(scope="session")
def source_db_session():
    """Session against journal_platform (the raw ETL source), not journaldb."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from app.core.config import settings

    engine = create_engine(settings.SOURCE_DATABASE_URL)
    Session = sessionmaker(bind=engine)
    session = Session()
    yield session
    session.close()


@pytest.fixture(scope="session")
def known_journal(client):
    """A real, existing journal to use across tests — fetched from the live
    database rather than hardcoded, since real IDs aren't 1..25 like the
    old prototype."""
    resp = client.get("/api/search", params={"q": "Academy of Management Review", "limit": 1})
    assert resp.status_code == 200
    journals = resp.json()["journals"]
    assert len(journals) > 0, "Expected 'Academy of Management Review' to exist in the real JournalDB"
    return journals[0]
