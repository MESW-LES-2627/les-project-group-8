"""PostgresPickRepository cases test_pick_repository.py leaves out (#747): an unknown answer type."""

import pytest

from picks.repository import PostgresPickRepository
from tests.integration.conftest import make_bet, make_pool


@pytest.fixture
def repo(conn):
    return PostgresPickRepository(lambda: conn)


def test_an_answer_of_an_unknown_type_is_an_error_and_saves_nothing(repo, conn, observer, ana):
    bet_id, _ = make_bet(observer, make_pool(observer, ana))

    with pytest.raises(TypeError, match="Unknown answer: 'Option 0'"):
        repo.create_or_replace(bet_id, ana, "Option 0")
    conn.commit()

    assert observer.execute("SELECT count(*) FROM picks WHERE bet_id = %s", (bet_id,)).fetchone() == (0,)
