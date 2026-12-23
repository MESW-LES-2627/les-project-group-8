"""Pools: request values and Bet states that the story tests leave out."""

from datetime import datetime, timedelta, timezone

import pytest

from tests.acceptance.steps import create_pool, iso, seed_pick, sign_in, stored_pool


@pytest.fixture
def now(clock):
    clock.now = datetime.now(timezone.utc).replace(microsecond=0)
    return clock.now


@pytest.mark.no_ac("API convention: a timestamp without a UTC offset is read as UTC")
def test_a_deadline_without_an_offset_is_read_as_utc(client, user_repo, now):
    # Given a deadline without a UTC offset
    _, headers = sign_in(user_repo)
    deadline = iso(now + timedelta(days=7)).removesuffix("Z")

    # When I create a Pool with it
    pool = create_pool(client, headers, deadline=deadline)

    # Then the deadline is that time in UTC
    assert pool["deadline"] == f"{deadline}Z"


@pytest.mark.no_ac("input validation: at_reveal_time needs a reveal_at on edit")
def test_changing_to_a_reveal_time_without_sending_one_is_refused(client, user_repo):
    # Given my Pool, which reveals at the Bet's deadline
    _, headers = sign_in(user_repo)
    pool = create_pool(client, headers)

    # When I change it to reveal at a set time, and leave the time out
    response = client.patch(f"/api/pools/{pool['id']}", json={"pick_visibility": "at_reveal_time"}, headers=headers)

    # Then it is refused, and the Pick visibility stays
    assert response.status_code == 400
    assert response.get_json() == {
        "error": "Field 'reveal_at' is required when pick_visibility is 'at_reveal_time'."
    }
    assert stored_pool(client, pool, headers)["pick_visibility"] == "at_bet_deadline"


@pytest.mark.ac("33.4")
def test_a_text_bet_is_not_resolved_without_judgements(client, user_repo, clock):
    # Given a closed text Bet
    _, headers = sign_in(user_repo)
    pool = create_pool(client, headers)
    path = f"/api/pools/{pool['id']}/bets"
    bet = client.post(path, json={"answer_type": "text", "statement": "Who scores first?"}, headers=headers)
    assert bet.status_code == 201
    clock.now = datetime.fromisoformat(pool["deadline"])

    # When its Decider resolves it without sending judgements
    response = client.post(f"{path}/{bet.get_json()['id']}/resolve", json={}, headers=headers)

    # Then it is refused, and the Bet stays unresolved
    assert response.status_code == 400
    assert response.get_json() == {"error": "Field 'judgements' must map Pick IDs to booleans."}
    assert stored_pool(client, pool, headers)["bets"][0]["resolution"] is None


@pytest.mark.no_ac("Bet state: a resolved Bet keeps its Picks even in an open Pool")
def test_a_pick_on_a_resolved_bet_cannot_be_withdrawn(client, user_repo, pool_repo, pick_repo):
    # Given an open Pool with my Pick on a resolved Bet: set up in the fake, since only a closed Pool's Bets
    # are resolved over HTTP
    ana, headers = sign_in(user_repo)
    pool = create_pool(client, headers)
    bet = seed_pick(client, pool_repo, pick_repo, ana, pool, headers, winner=0)

    # When I withdraw the Pick
    response = client.delete(f"/api/pools/{pool['id']}/bets/{bet['id']}/picks/me", headers=headers)

    # Then it is refused, and the Pick stays
    assert response.status_code == 409
    assert response.get_json() == {"error": "Picks are closed for this bet."}
    assert pick_repo.get(bet["id"], ana.id) is not None
