"""Two requests on the same Pool at once, each on its own connection (ADR 0012, #782).

The first request runs its service and keeps its transaction open. The second one must wait for it and
then answer from the Pool as the first one left it. A test commits each request itself.
"""

import re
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
from shared.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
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
    """Ana's open Pool with a choice Bet and a text Bet, and her closed Pool with an unresolved Bet.

    In the open Pool Bruno is a Member, Carla asked to join and Dani did not.
    """

    pool_id: str
    bet_id: str
    outcome_ids: list[str]
    text_bet_id: str
    closed_pool_id: str
    closed_bet_id: str
    winner: str
    ana: User
    bruno: User
    carla: User
    dani: User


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
    ana, bruno, carla, dani = (User(make_account(name), name) for name in ("Ana", "Bruno", "Carla", "Dani"))
    pool_id = make_pool(observer, ana.id)
    add_member(observer, pool_id, bruno.id)
    add_member(observer, pool_id, carla.id, "requested")
    bet_id, outcome_ids = make_bet(observer, pool_id)
    text_bet_id, _ = make_bet(observer, pool_id, options=0, answer_type="text")
    closed_pool_id = make_pool(observer, ana.id, deadline="now() - interval '1 day'")
    closed_bet_id, (winner, _) = make_bet(observer, closed_pool_id)
    return Scenario(
        pool_id, bet_id, outcome_ids, text_bet_id, closed_pool_id, closed_bet_id, winner, ana, bruno, carla, dani
    )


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


# (id, what the first request does, what the second one asks, the refusal it gets)
REFUSALS = [
    ("move the deadline, once closed",
     lambda r, s: r.pools.close_picking(s.pool_id, s.ana),
     lambda r, s: r.pools.update_pool(s.pool_id, {"deadline": later(days=9)}, s.ana),
     ConflictError("This pool is closed, and a closed pool never reopens.")),
    ("move the deadline, once a later lock is planned",
     lambda r, s: r.pools.update_pool(s.pool_id, {"lock_at": later(hours=20)}, s.ana),
     lambda r, s: r.pools.update_pool(s.pool_id, {"deadline": later(hours=10)}, s.ana),
     ValidationError("Field 'lock_at' must be no later than the deadline.")),
    ("hide the Picks, once revealed",
     lambda r, s: r.pools.update_pool(s.pool_id, {"pick_visibility": "always"}, s.ana),
     lambda r, s: r.pools.update_pool(s.pool_id, {"pick_visibility": "at_pool_deadline"}, s.ana),
     ConflictError("A revealed bet can never be hidden again.")),
    ("close picking, once closed",
     lambda r, s: r.pools.close_picking(s.pool_id, s.ana),
     lambda r, s: r.pools.close_picking(s.pool_id, s.ana),
     ConflictError("This pool is closed, and a closed pool never reopens.")),
    ("lock Picks, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     ConflictError("Picks are already locked for this pool.")),
    ("reveal, once the Pool is deleted",
     lambda r, s: r.pools.delete_pool(s.pool_id, s.ana),
     lambda r, s: r.pools.reveal_now(s.pool_id, s.ana),
     NotFoundError("Pool not found.")),
    ("delete the Pool, once a Bet is resolved",
     lambda r, s: r.resolutions.resolve_bet(s.closed_pool_id, s.closed_bet_id, {"winning_outcome_id": s.winner}, s.ana),
     lambda r, s: r.pools.delete_pool(s.closed_pool_id, s.ana),
     ConflictError("This pool has a resolved bet.")),
    ("add a Bet, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.pools.create_bet(s.pool_id, {"statement": "Who scores?", "options": ["A", "B"]}, s.ana),
     ValidationError("Bets cannot be added while picks are locked.")),
    ("replace the Outcomes, once picked",
     lambda r, s: r.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno),
     lambda r, s: r.pools.update_bet(s.bet_id, {"options": ["Home", "Away"]}, s.ana),
     ConflictError("Outcomes and answer type cannot be changed once a bet has picks.")),
    ("replace the Outcomes, once the Bet becomes text",
     lambda r, s: r.pools.update_bet(s.bet_id, {"answer_type": "text"}, s.ana),
     lambda r, s: r.pools.update_bet(s.bet_id, {"options": ["Home", "Away"]}, s.ana),
     ValidationError("Field 'options' is not accepted for a text bet.")),
    ("delete a Bet, once resolved",
     lambda r, s: r.resolutions.resolve_bet(s.closed_pool_id, s.closed_bet_id, {"winning_outcome_id": s.winner}, s.ana),
     lambda r, s: r.pools.delete_bet(s.closed_bet_id, s.ana),
     ConflictError("This bet is already resolved.")),
    ("delete a Bet, once deleted",
     lambda r, s: r.pools.delete_bet(s.bet_id, s.ana),
     lambda r, s: r.pools.delete_bet(s.bet_id, s.ana),
     NotFoundError("Bet not found.")),
    ("resolve a Bet, once resolved",
     lambda r, s: r.resolutions.resolve_bet(s.closed_pool_id, s.closed_bet_id, {"winning_outcome_id": s.winner}, s.ana),
     lambda r, s: r.resolutions.resolve_bet(s.closed_pool_id, s.closed_bet_id, {"winning_outcome_id": s.winner}, s.ana),
     ConflictError("This bet is already resolved.")),
    ("ask to join, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.pools.request_join(s.pool_id, s.dani),
     ConflictError("Join requests are closed while picks are locked.")),
    ("approve, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.pools.approve_request(s.pool_id, s.carla.id, s.ana),
     ConflictError("Join requests are closed while picks are locked.")),
    ("approve, once cancelled",
     lambda r, s: r.pools.cancel_request(s.pool_id, s.carla),
     lambda r, s: r.pools.approve_request(s.pool_id, s.carla.id, s.ana),
     NotFoundError("Join request not found.")),
    ("approve all, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.pools.approve_all_requests(s.pool_id, s.ana),
     ConflictError("Join requests are closed while picks are locked.")),
    ("cancel a request, once rejected",
     lambda r, s: r.pools.reject_request(s.pool_id, s.carla.id, s.ana),
     lambda r, s: r.pools.cancel_request(s.pool_id, s.carla),
     NotFoundError("Join request not found.")),
    ("reject a request, once cancelled",
     lambda r, s: r.pools.cancel_request(s.pool_id, s.carla),
     lambda r, s: r.pools.reject_request(s.pool_id, s.carla.id, s.ana),
     NotFoundError("Join request not found.")),
    ("leave, once removed",
     lambda r, s: r.picks.remove_member(s.pool_id, s.bruno.id, "keep", s.ana),
     lambda r, s: r.pools.leave(s.pool_id, s.bruno),
     NotFoundError("You are not a member of this pool.")),
    ("remove a Member, once they left",
     lambda r, s: r.pools.leave(s.pool_id, s.bruno),
     lambda r, s: r.picks.remove_member(s.pool_id, s.bruno.id, "delete", s.ana),
     NotFoundError("Member not found.")),
    ("pick, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno),
     ValidationError("Picks are locked for this pool.")),
    ("pick, once removed",
     lambda r, s: r.picks.remove_member(s.pool_id, s.bruno.id, "delete", s.ana),
     lambda r, s: r.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno),
     ForbiddenError("Only members of this pool can make picks.")),
    ("pick, once the Outcomes are replaced",
     lambda r, s: r.pools.update_bet(s.bet_id, {"options": ["Home", "Away"]}, s.ana),
     lambda r, s: r.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno),
     ValidationError("Field 'outcome_id' must be one of the bet's options.")),
    ("withdraw a Pick, once locked",
     lambda r, s: r.pools.lock_picks(s.pool_id, s.ana),
     lambda r, s: r.picks.withdraw_pick(s.pool_id, s.bet_id, s.bruno),
     ConflictError("Picks are locked for this pool.")),
]


def later(**after) -> str:
    return (datetime.now(timezone.utc) + timedelta(**after)).isoformat()


@pytest.mark.parametrize("change, ask, refusal", [case[1:] for case in REFUSALS], ids=[case[0] for case in REFUSALS])
def test_a_request_waits_for_a_change_and_is_refused_by_the_changed_pool(
    requests, scenario, observer, change, ask, refusal
):
    # Given a request that changed the Pool and has not committed yet
    first, second = requests
    change(first, scenario)

    # When another request, which the Pool allowed before that change, arrives
    # Then it waits, and gets the reason the changed Pool gives
    with pytest.raises(type(refusal), match=f"^{re.escape(str(refusal))}$"):
        answer_after(first, second, observer, lambda: ask(second, scenario))


def test_removing_a_member_waits_for_their_pick_and_deletes_it(requests, scenario, observer):
    picking, removing = requests
    s = scenario
    picking.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno)

    answer_after(
        picking, removing, observer, lambda: removing.picks.remove_member(s.pool_id, s.bruno.id, "delete", s.ana)
    )

    assert saved_answers(observer, s.bet_id) == []


def test_two_join_requests_sent_at_once_return_the_same_one(requests, scenario, observer):
    first, second = requests
    s = scenario
    saved, created = first.pools.request_join(s.pool_id, s.dani)

    repeated, created_again = answer_after(first, second, observer, lambda: second.pools.request_join(s.pool_id, s.dani))

    assert (created, created_again) == (True, False)
    assert repeated == saved


@pytest.mark.parametrize(
    "ask, refusal",
    [
        (lambda r, s: r.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[1]}, s.bruno), ValidationError),
        (lambda r, s: r.picks.withdraw_pick(s.pool_id, s.bet_id, s.bruno), ConflictError),
    ],
    ids=["save", "withdraw"],
)
def test_a_second_request_on_the_same_pick_is_refused_if_picks_lock_while_it_waits(
    requests, scenario, observer, clock, ask, refusal
):
    # Given a planned lock, and Bruno's Pick being saved before it
    first, second = requests
    s = scenario
    lock_at = clock.now + timedelta(hours=1)
    observer.execute("UPDATE pools SET lock_at = %s WHERE id = %s", (lock_at, s.pool_id))
    first.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno)

    # When Bruno replaces or withdraws it, and Picks lock while that request waits for the first one
    with ThreadPoolExecutor(max_workers=1) as worker:
        pending = worker.submit(ask, second, s)
        wait_until_blocked(observer, second.connection)
        clock.now = lock_at
        first.connection.commit()

        # Then it is refused, and the first Pick stays
        with pytest.raises(refusal, match="Picks are locked for this pool."):
            pending.result(timeout=5)
    assert saved_answers(observer, s.bet_id) == [(s.bruno.id, s.outcome_ids[0], None)]


def test_members_save_their_picks_without_waiting_for_each_other(requests, scenario, observer):
    # Given Bruno's Pick, not committed yet
    first, second = requests
    s = scenario
    first.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[0]}, s.bruno)

    # When Ana picks on the same Bet, then her Pick is saved first
    second.picks.save_pick(s.pool_id, s.bet_id, {"outcome_id": s.outcome_ids[1]}, s.ana)
    second.connection.commit()
    assert saved_answers(observer, s.bet_id) == [(s.ana.id, s.outcome_ids[1], None)]
