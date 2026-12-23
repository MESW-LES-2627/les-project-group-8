"""Two requests on the same Pool at once, each on its own connection (ADR 0012, #782).

The first request runs its service and keeps its transaction open. The second one must wait for it and
then answer from the Pool as the first one left it. A test commits each request itself.
"""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from time import sleep

import psycopg
import pytest

from picks.repository import PostgresPickRepository
from picks.service import PickService
from pools.repository import PostgresPoolRepository
from pools.service import PoolService
from resolutions.service import ResolutionService
from shared.errors import ValidationError
from tests.fakes.clock import FakeClock
from tests.integration.conftest import add_member, is_blocked, make_bet, make_pool, wait_until_blocked
from users.models import User


class Request:
    """The services of one request, on a connection of its own."""

    def __init__(self, connection, clock):
        self.connection = connection
        self.pick_repository = PostgresPickRepository(lambda: connection)
        self.pools = PoolService(PostgresPoolRepository(lambda: connection), clock)
        self.picks = PickService(self.pick_repository, self.pools, clock)
        self.resolutions = ResolutionService(self.pools, self.picks, clock)


@dataclass
class Scenario:
    """Ana's open Pool with a choice Bet and a text Bet. Bruno is a Member and Carla asked to join."""

    pool_id: str
    bet_id: str
    outcome_ids: list[str]
    text_bet_id: str
    ana: User
    bruno: User
    carla: User


@pytest.fixture
def clock():
    clock = FakeClock()
    clock.now = datetime.now(timezone.utc)
    return clock


@pytest.fixture
def requests(database_url, make_account, clock):
    """The first and the second request. A request that waits for too long fails instead of hanging."""
    options = "-c statement_timeout=6000"
    with psycopg.connect(database_url, options=options) as first, psycopg.connect(database_url, options=options) as second:
        yield Request(first, clock), Request(second, clock)


@pytest.fixture
def scenario(observer, make_account):
    ana, bruno, carla = (User(make_account(name), name) for name in ("Ana", "Bruno", "Carla"))
    pool_id = make_pool(observer, ana.id)
    add_member(observer, pool_id, bruno.id)
    add_member(observer, pool_id, carla.id, "requested")
    bet_id, outcome_ids = make_bet(observer, pool_id)
    text_bet_id, _ = make_bet(observer, pool_id, options=0, answer_type="text")
    return Scenario(pool_id, bet_id, outcome_ids, text_bet_id, ana, bruno, carla)


def saved_answers(observer, bet_id: str) -> list[tuple]:
    """(user_id, outcome_id, answer_text) of each committed Pick on the Bet."""
    return observer.execute(
        "SELECT user_id::text, outcome_id::text, answer_text FROM picks WHERE bet_id = %s", (bet_id,)
    ).fetchall()


def answer_after(first: Request, second: Request, observer, call):
    """What `call` on the second request answers, once it waited for the first one to commit."""
    with ThreadPoolExecutor(max_workers=1) as worker:
        pending = worker.submit(call)
        wait_until_blocked(observer, second.connection)
        first.connection.commit()
        answer = pending.result(timeout=5)
    second.connection.commit()
    return answer


def test_a_text_pick_saved_while_its_bet_is_resolved_must_be_judged(requests, scenario, observer, clock):
    # Given Bruno's text Pick, still being saved when the deadline passes
    picking, resolving = requests
    s = scenario
    picking.picks.save_pick(s.pool_id, s.text_bet_id, {"answer_text": "Messi"}, s.bruno)
    clock.now += timedelta(days=2)

    # When the Decider, who saw no Picks, resolves the Bet
    # Then the Resolution is refused, since it leaves out Bruno's Pick
    with pytest.raises(ValidationError, match="Classify every answer to this bet."):
        answer_after(picking, resolving, observer, lambda: resolving.resolutions.resolve_bet(
            s.pool_id, s.text_bet_id, {"judgements": {}}, s.ana
        ))


def test_deleting_a_former_members_picks_keeps_the_one_they_make_once_approved_again(
    requests, scenario, observer, monkeypatch
):
    # Given Carla, a former Member with a Pick, whose new Join request is pending
    deleting, returning = requests
    s = scenario
    old, new = s.outcome_ids
    observer.execute("INSERT INTO picks (bet_id, user_id, outcome_id) VALUES (%s, %s, %s)", (s.bet_id, s.carla.id, old))
    delete = deleting.pick_repository.delete_user_picks

    def approve_and_pick():
        returning.pools.approve_request(s.pool_id, s.carla.id, s.ana)
        returning.connection.commit()
        returning.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": new}, s.carla)
        returning.connection.commit()

    with ThreadPoolExecutor(max_workers=1) as worker:

        def approved_first(*args):
            nonlocal approval
            approval = worker.submit(approve_and_pick)
            while not approval.done() and not is_blocked(observer, returning.connection):
                sleep(0.01)
            return delete(*args)

        # When Ana deletes Carla's Picks, and Carla is approved and picks before they are deleted
        approval = None
        monkeypatch.setattr(deleting.pick_repository, "delete_user_picks", approved_first)
        deleting.picks.delete_former_member_picks(s.pool_id, s.carla.id, s.ana)
        deleting.connection.commit()
        approval.result(timeout=5)

    # Then only the old Pick is deleted
    assert saved_answers(observer, s.bet_id) == [(s.carla.id, new, None)]
