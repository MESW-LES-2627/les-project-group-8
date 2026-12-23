"""Pools: another request changes the Pool or the Bet between this request's read and its write.

Each test wraps the fake's method so that the other request's change lands first, then lets the real call run.
"""

from dataclasses import replace
from datetime import datetime, timedelta, timezone

import pytest

from pools.answers import AnswerType, ChoiceAnswer
from pools.models import BetChanges, MembershipStatus, PoolChanges
from tests.acceptance.steps import create_bet, create_pool, iso, join, sign_in, stored_pool


@pytest.fixture
def now(clock):
    clock.now = datetime.now(timezone.utc).replace(microsecond=0)
    return clock.now


@pytest.fixture
def scenario(client, user_repo, now):
    """Ana's open Pool with one Bet, and Bruno, who is not a Member yet."""
    _, ana_headers = sign_in(user_repo, name="Ana")
    bruno, bruno_headers = sign_in(user_repo, name="Bruno")
    pool = create_pool(client, ana_headers, deadline=iso(now + timedelta(days=7)))
    return pool, create_bet(client, pool["id"], ana_headers), ana_headers, (bruno, bruno_headers)


def happens_before(monkeypatch, repo, method: str, change) -> None:
    """Run `change` just before each call to the repository's `method`."""
    call = getattr(repo, method)

    def changed_first(*args):
        change()
        return call(*args)

    monkeypatch.setattr(repo, method, changed_first)


@pytest.mark.ac("50.3")
def test_a_pick_made_while_the_bet_was_being_edited_keeps_its_outcomes(
    client, scenario, pool_repo, pick_repo, now, monkeypatch
):
    # Given my open Bet with no Picks, where Bruno picks after my edit has read it
    pool, bet, ana, (bruno, bruno_headers) = scenario
    join(client, pool, ana, bruno, bruno_headers)
    picked = ChoiceAnswer(bet["options"][0]["id"])
    happens_before(
        monkeypatch,
        pool_repo,
        "update_bet",
        lambda: pick_repo.create_or_replace(bet["id"], bruno.id, picked, lambda: now),
    )

    # When I change its Outcomes
    response = client.patch(f"/api/bets/{bet['id']}", json={"options": ["Home", "Away"]}, headers=ana)

    # Then it is refused because of the Pick, and the Outcomes stay
    assert response.status_code == 409
    assert response.get_json() == {"error": "Outcomes and answer type cannot be changed once a bet has picks."}
    assert stored_pool(client, pool, ana)["bets"][0]["options"] == bet["options"]


@pytest.mark.no_ac("race: Picks locked and unlocked again during a Bet edit")
def test_a_bet_edit_refused_by_a_lock_that_is_gone_again_asks_to_retry(
    client, scenario, pool_repo, now, monkeypatch
):
    # Given my open Bet, whose Pool is locked when my edit is saved and unlocked when it is read again
    pool, bet, ana, _ = scenario
    update_bet = pool_repo.update_bet

    def locked_meanwhile(*args):
        pool_repo.update_pool(pool["id"], PoolChanges(lock_at=now), now)
        saved = update_bet(*args)
        pool_repo.update_pool(pool["id"], PoolChanges(lock_at=None), now)
        return saved

    monkeypatch.setattr(pool_repo, "update_bet", locked_meanwhile)

    # When I change its Outcomes
    response = client.patch(f"/api/bets/{bet['id']}", json={"options": ["Home", "Away"]}, headers=ana)

    # Then I am asked to try again, and the Outcomes stay
    assert response.status_code == 409
    assert response.get_json() == {"error": "This bet changed while it was being edited. Try again."}
    assert stored_pool(client, pool, ana)["bets"][0]["options"] == bet["options"]


@pytest.mark.no_ac("race: a Bet changes answer type between validating and saving an edit")
def test_an_outcomes_edit_is_refused_when_the_bet_becomes_text(client, scenario, pool_repo, now, monkeypatch):
    pool, bet, ana, _ = scenario
    bet_id = bet["id"]
    update_bet = pool_repo.update_bet

    def switch_to_text():
        saved = update_bet(pool["id"], bet_id, BetChanges(answer_type=AnswerType.TEXT, options=()), lambda: now)
        assert saved is not None

    happens_before(monkeypatch, pool_repo, "update_bet", switch_to_text)

    response = client.patch(f"/api/bets/{bet_id}", json={"options": ["Home", "Away"]}, headers=ana)

    assert response.status_code == 400
    assert response.get_json() == {"error": "Field 'options' is not accepted for a text bet."}
    saved_bet = stored_pool(client, pool, ana)["bets"][0]
    assert saved_bet["answer_type"] == "text"
    assert saved_bet["options"] == []


@pytest.mark.parametrize(
    "method, body", [("PATCH", {"statement": "Who wins?"}), ("DELETE", None)], ids=["edit", "delete"]
)
@pytest.mark.no_ac("race: a Bet deleted between the reads of its Pool and of its Pool's Bets gives 404")
def test_a_bet_deleted_while_its_pool_was_being_read_is_not_found(
    client, scenario, pool_repo, monkeypatch, method, body
):
    # Given my Bet, deleted after the repository read its Pool's row and before it read the Pool's Bets:
    # they are two statements, so the Pool comes back without the Bet
    pool, bet, ana, _ = scenario
    read = pool_repo.get_pool_for_bet

    def deleted_between_reads(bet_id):
        found = read(bet_id)
        assert pool_repo.delete_unresolved_bet(pool["id"], bet_id)
        return replace(found, bets=())

    monkeypatch.setattr(pool_repo, "get_pool_for_bet", deleted_between_reads)

    # When I edit or delete the Bet
    response = client.open(f"/api/bets/{bet['id']}", method=method, json=body, headers=ana)

    # Then the Bet is not found
    assert response.status_code == 404
    assert response.get_json() == {"error": "Bet not found."}


@pytest.mark.no_ac("race: a Pool deleted while it was being saved gives 404")
def test_a_pool_deleted_while_it_was_being_edited_is_not_found(client, scenario, pool_repo, monkeypatch):
    # Given my Pool, which another request deletes after my edit has read it
    pool, _, ana, _ = scenario
    happens_before(
        monkeypatch, pool_repo, "update_pool", lambda: pool_repo.delete_pool(pool["id"], pool["creator"]["id"])
    )

    # When I rename it
    response = client.patch(f"/api/pools/{pool['id']}", json={"name": "Final"}, headers=ana)

    # Then the Pool is not found
    assert response.status_code == 404
    assert response.get_json() == {"error": "Pool not found."}


@pytest.mark.no_ac("race: a Join request cancelled while it was being approved gives 404")
def test_a_request_cancelled_while_it_was_being_approved_makes_no_member(client, scenario, pool_repo, monkeypatch):
    # Given Bruno's pending Join request, which he cancels after my approval has read it
    pool, _, ana, (bruno, bruno_headers) = scenario
    assert client.post(f"/api/pools/{pool['id']}/requests", headers=bruno_headers).status_code == 201
    happens_before(
        monkeypatch, pool_repo, "approve_join_request",
        lambda: pool_repo.delete_membership(pool["id"], bruno.id, MembershipStatus.REQUESTED),
    )

    # When I approve it
    response = client.post(f"/api/pools/{pool['id']}/requests/{bruno.id}/approve", headers=ana)

    # Then the request is not found, and Bruno is not a Member
    assert response.status_code == 404
    assert response.get_json() == {"error": "Join request not found."}
    assert stored_pool(client, pool, bruno_headers)["membership"] == "none"


@pytest.mark.parametrize(
    "is_member, path, by_ana, error",
    [
        (False, "requests/me", False, "Join request not found."),
        (False, "requests/{bruno}", True, "Join request not found."),
        (True, "members/me", False, "You are not a member of this pool."),
        (True, "members/{bruno}?picks=keep", True, "Member not found."),
    ],
    ids=["cancel", "reject", "leave", "remove"],
)
@pytest.mark.no_ac("race: a Join request or membership deleted by another request first gives 404")
def test_a_request_or_membership_that_is_already_gone_is_not_found(
    client, scenario, pool_repo, monkeypatch, is_member, path, by_ana, error
):
    # Given Bruno's Join request or membership, which another request deletes after this one has read it
    pool, _, ana, (bruno, bruno_headers) = scenario
    if is_member:
        join(client, pool, ana, bruno, bruno_headers)
    else:
        assert client.post(f"/api/pools/{pool['id']}/requests", headers=bruno_headers).status_code == 201
    delete = pool_repo.delete_membership

    def deleted_first(*args):
        assert delete(*args)
        return delete(*args)

    monkeypatch.setattr(pool_repo, "delete_membership", deleted_first)

    # When Bruno, or Ana as the Creator, deletes it
    response = client.delete(
        f"/api/pools/{pool['id']}/{path.format(bruno=bruno.id)}", headers=ana if by_ana else bruno_headers
    )

    # Then it is not found
    assert response.status_code == 404
    assert response.get_json() == {"error": error}
