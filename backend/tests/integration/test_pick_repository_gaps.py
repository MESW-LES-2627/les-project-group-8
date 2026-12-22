"""PostgresPickRepository cases test_pick_repository.py leaves out (#747): a deleted Pool, an unknown answer type."""

from datetime import datetime, timezone

import pytest

from picks.repository import PostgresPickRepository
from pools.answers import ChoiceAnswer
from tests.integration.conftest import make_bet, make_pool

# Before every test Pool's default deadline, a day from now.
NOW = datetime.now(timezone.utc)


@pytest.fixture
def repo(conn):
    return PostgresPickRepository(lambda: conn)


def test_withdraw_is_refused_once_the_pool_is_deleted(repo, conn, observer, ana):
    pool_id = make_pool(observer, ana)
    bet_id, (first, _) = make_bet(observer, pool_id)
    assert repo.create_or_replace(bet_id, ana, ChoiceAnswer(first), lambda: NOW) is not None
    conn.commit()
    observer.execute("DELETE FROM pools WHERE id = %s", (pool_id,))

    # None: a guard refused it. False would mean the User had no Pick.
    assert repo.withdraw_pick(pool_id, bet_id, ana, lambda: NOW) is None


def test_an_answer_of_an_unknown_type_is_an_error_and_saves_nothing(repo, conn, observer, ana):
    bet_id, _ = make_bet(observer, make_pool(observer, ana))

    with pytest.raises(TypeError, match="Unknown answer: 'Option 0'"):
        repo.create_or_replace(bet_id, ana, "Option 0", lambda: NOW)
    conn.commit()

    assert observer.execute("SELECT count(*) FROM picks WHERE bet_id = %s", (bet_id,)).fetchone() == (0,)
