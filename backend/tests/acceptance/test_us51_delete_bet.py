"""US51: Delete a Bet until it is resolved (ADR 0009)."""

from datetime import datetime
from uuid import uuid4

import pytest

from pools.models import UserSummary
from tests.acceptance.steps import create_bet, create_pool, seed_pick, sign_in, stored_pool


@pytest.fixture
def creator_pool(client, user_repo):
    _, creator = sign_in(user_repo)
    return create_pool(client, creator), creator


@pytest.mark.parametrize("closed", [False, True], ids=["open", "closed"])
def test_creator_deletes_unresolved_bet_with_its_picks(
    client, clock, creator_pool, user_repo, pool_repo, pick_repo, closed
):
    pool, creator = creator_pool
    member, _ = sign_in(user_repo, name="Ben")
    bet = seed_pick(client, pool_repo, pick_repo, member, pool, creator)
    other = seed_pick(client, pool_repo, pick_repo, member, pool, creator)
    if closed:
        clock.now = datetime.fromisoformat(pool["deadline"])

    url = f"/api/bets/{bet['id']}"
    response = client.delete(url, headers=creator)

    assert response.status_code == 204
    assert response.data == b""
    assert [item["id"] for item in stored_pool(client, pool, creator)["bets"]] == [other["id"]]
    assert pick_repo.get(bet["id"], member.id) is None
    assert pick_repo.get(other["id"], member.id) is not None
    repeated = client.delete(url, headers=creator)
    assert repeated.status_code == 404
    assert repeated.get_json() == {"error": "Bet not found."}


def test_creator_sees_only_the_count_of_hidden_picks(
    client, creator_pool, user_repo, pool_repo, pick_repo
):
    pool, creator = creator_pool
    member, member_headers = sign_in(user_repo, name="Ben")
    bet = seed_pick(client, pool_repo, pick_repo, member, pool, creator)
    empty = create_bet(client, pool["id"], creator)
    assert stored_pool(client, pool, creator)["bets"] == [
        {**bet, "pick_count": 1},
        {**empty, "pick_count": 0},
    ]
    assert stored_pool(client, pool, member_headers)["bets"] == [bet, empty]
    assert stored_pool(client, pool, {})["bets"] == [bet, empty]
    assert client.get(f"/api/pools/{pool['id']}/picks", headers=creator).get_json() == {"picks": []}


@pytest.mark.parametrize("answer_type", ["choice", "text"])
def test_resolved_bet_returns_conflict(client, clock, creator_pool, answer_type):
    pool, creator = creator_pool
    if answer_type == "text":
        response = client.post(
            f"/api/pools/{pool['id']}/bets",
            json={"answer_type": "text", "statement": "Who scores first?"},
            headers=creator,
        )
        assert response.status_code == 201
        bet = response.get_json()
    else:
        bet = create_bet(client, pool["id"], creator)
    clock.now = datetime.fromisoformat(pool["deadline"])
    resolution = {"judgements": {}} if answer_type == "text" else {"winning_outcome_id": bet["options"][0]["id"]}
    resolved = client.post(
        f"/api/pools/{pool['id']}/bets/{bet['id']}/resolve", json=resolution, headers=creator
    )
    assert resolved.status_code == 200

    response = client.delete(f"/api/bets/{bet['id']}", headers=creator)

    assert response.status_code == 409
    assert response.get_json() == {"error": "This bet is already resolved."}
    assert stored_pool(client, pool, creator)["bets"][0]["resolution"] == resolved.get_json()["resolution"]


def test_only_the_creator_may_delete(client, creator_pool, user_repo, pool_repo):
    pool, creator = creator_pool
    decider, decider_headers = sign_in(user_repo, name="Ben")
    bet = create_bet(client, pool["id"], creator)
    pool_repo.pools[0].decider = UserSummary.of(decider)
    url = f"/api/bets/{bet['id']}"

    response = client.delete(url, headers=decider_headers)
    assert response.status_code == 403
    assert response.get_json() == {"error": "Only the pool's creator can delete its bets."}
    response = client.delete(url)
    assert response.status_code == 401
    assert response.get_json() == {"error": "Authentication required."}
    assert stored_pool(client, pool, creator)["bets"][0]["id"] == bet["id"]


@pytest.mark.parametrize("bet_id", ["invalid", str(uuid4())])
def test_missing_bet_returns_not_found(client, creator_pool, bet_id):
    _, creator = creator_pool
    response = client.delete(f"/api/bets/{bet_id}", headers=creator)
    assert response.status_code == 404
    assert response.get_json() == {"error": "Bet not found."}


@pytest.mark.parametrize(
    ("concurrent_change", "status", "message"),
    [
        ("resolve", 409, "This bet is already resolved."),
        ("delete", 404, "Bet not found."),
    ],
)
def test_delete_checks_the_current_bet(
    client, creator_pool, pool_repo, monkeypatch, concurrent_change, status, message
):
    pool, creator = creator_pool
    bet = create_bet(client, pool["id"], creator)
    delete = pool_repo.delete_unresolved_bet

    def change_first(pool_id, bet_id):
        if concurrent_change == "resolve":
            pool_repo.resolve_bet(pool_id, bet_id, bet["options"][0]["id"])
        else:
            delete(pool_id, bet_id)
        return delete(pool_id, bet_id)

    monkeypatch.setattr(pool_repo, "delete_unresolved_bet", change_first)
    response = client.delete(f"/api/bets/{bet['id']}", headers=creator)
    assert response.status_code == status
    assert response.get_json() == {"error": message}
