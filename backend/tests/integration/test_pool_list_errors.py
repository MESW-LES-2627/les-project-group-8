"""PostgresPoolRepository.list_pools raises a database error the User's search did not cause (ADR 0012, US40)."""

import psycopg
import pytest
from psycopg.errors import InvalidRegularExpression, QueryCanceled

from pools import repository
from pools.listing import PoolSearch
from pools.repository import PostgresPoolRepository


@pytest.fixture
def repo(conn):
    return PostgresPoolRepository(lambda: conn)


def test_list_pools_raises_a_timeout_when_there_is_no_search(repo, conn, database_url):
    # The timeout also counts time spent waiting on a lock, so a held lock makes the read outlive it.
    conn.execute("SET LOCAL statement_timeout = '200ms'")
    with psycopg.connect(database_url) as holder:
        holder.execute("LOCK TABLE pools IN ACCESS EXCLUSIVE MODE")

        with pytest.raises(QueryCanceled):
            repo.list_pools()


def test_list_pools_raises_a_refused_pattern_that_is_not_the_users_regex(repo, monkeypatch):
    # Literal mode escapes the text itself, so a refused pattern there is our bug, not a bad search.
    monkeypatch.setattr(repository, "_literal_pattern", lambda text: text)

    with pytest.raises(InvalidRegularExpression):
        repo.list_pools(search=PoolSearch("("))
