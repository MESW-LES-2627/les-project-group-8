"""create_connection_pool, which reads DATABASE_URL from the environment (ADR 0012)."""

import pytest

import shared.db
from shared.db import create_connection_pool


def test_building_the_connection_pool_without_database_url_fails_clearly(monkeypatch):
    # A developer's backend/.env must not set the variable again.
    monkeypatch.setattr(shared.db, "load_dotenv", lambda: None)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(RuntimeError, match="DATABASE_URL must be set"):
        create_connection_pool()
