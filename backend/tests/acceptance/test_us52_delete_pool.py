"""US52: Delete a Pool while none of its Bets is resolved."""

from datetime import datetime
from uuid import uuid4

import pytest

from tests.acceptance.steps import bearer, create_bet, create_pool, seed_pick, sign_in, stored_pool, token_for


@pytest.fixture
def creator_pool(client, user_repo):
    _, creator = sign_in(user_repo)
    return create_pool(client, creator), creator


@pytest.mark.parametrize(
    ("bet_count", "closed"),
    [(0, False), (2, False), (2, True)],
    ids=["empty", "open", "closed"],
)
def test_creator_deletes_the_pool_and_its_unresolved_bets_and_picks(
    client, clock, creator_pool, user_repo, pool_repo, pick_repo, bet_count, closed
):
    pool, creator = creator_pool
    member, _ = sign_in(user_repo, name="Ben")
    bets = [seed_pick(client, pool_repo, pick_repo, member, pool, creator) for _ in range(bet_count)]
    other_pool = create_pool(client, creator, name="Another Pool")
    other_bet = seed_pick(client, pool_repo, pick_repo, member, other_pool, creator)
    if closed:
        clock.now = datetime.fromisoformat(pool["deadline"])

    url = f"/api/pools/{pool['id']}"
    response = client.delete(url, headers=creator)

    assert response.status_code == 204
    assert response.data == b""
    assert client.get(url, headers=creator).status_code == 404
    for bet in bets:
        assert pool_repo.get_pool_for_bet(bet["id"]) is None
        assert pick_repo.get(bet["id"], member.id) is None
    assert stored_pool(client, other_pool, creator)["bets"][0]["id"] == other_bet["id"]
    assert pick_repo.get(other_bet["id"], member.id) is not None
    repeated = client.delete(url, headers=creator)
    assert repeated.status_code == 404
    assert repeated.get_json() == {"error": "Pool not found."}


@pytest.mark.parametrize("answer_type", ["choice", "text"])
def test_any_resolved_bet_prevents_deletion(client, clock, creator_pool, answer_type):
    pool, creator = creator_pool
    unresolved = create_bet(client, pool["id"], creator)
    if answer_type == "choice":
        bet = create_bet(client, pool["id"], creator)
        resolution = {"winning_outcome_id": bet["options"][0]["id"]}
    else:
        response = client.post(
            f"/api/pools/{pool['id']}/bets",
            json={"answer_type": "text", "statement": "Who scores first?"},
            headers=creator,
        )
        assert response.status_code == 201
        bet = response.get_json()
        resolution = {"judgements": {}}
    clock.now = datetime.fromisoformat(pool["deadline"])
    resolved = client.post(
        f"/api/pools/{pool['id']}/bets/{bet['id']}/resolve", json=resolution, headers=creator
    )
    assert resolved.status_code == 200

    response = client.delete(f"/api/pools/{pool['id']}", headers=creator)

    assert response.status_code == 409
    assert response.get_json() == {"error": "This pool has a resolved bet."}
    bets = {item["id"]: item["resolution"] for item in stored_pool(client, pool, creator)["bets"]}
    assert bets == {unresolved["id"]: None, bet["id"]: resolved.get_json()["resolution"]}


def test_only_the_creator_may_delete_an_unlisted_pool(client, user_repo):
    _, creator = sign_in(user_repo)
    pool = create_pool(client, creator, listed=False)
    _, other_user = sign_in(user_repo, name="Ben")

    response = client.delete(f"/api/pools/{pool['id']}", headers=other_user)

    assert response.status_code == 403
    assert response.get_json() == {"error": "Only the pool's creator can delete the pool."}
    assert stored_pool(client, pool, creator)["id"] == pool["id"]


@pytest.mark.parametrize(
    ("status", "message"),
    [(401, "Authentication required."), (403, "No user exists for this account.")],
)
def test_deletion_requires_a_signed_in_user(client, creator_pool, status, message):
    pool, creator = creator_pool
    headers = {} if status == 401 else bearer(token_for(str(uuid4())))

    response = client.delete(f"/api/pools/{pool['id']}", headers=headers)

    assert response.status_code == status
    assert response.get_json() == {"error": message}
    assert stored_pool(client, pool, creator)["id"] == pool["id"]


@pytest.mark.parametrize("pool_id", ["invalid", str(uuid4())])
def test_missing_pool_returns_not_found(client, creator_pool, pool_id):
    _, creator = creator_pool

    response = client.delete(f"/api/pools/{pool_id}", headers=creator)

    assert response.status_code == 404
    assert response.get_json() == {"error": "Pool not found."}


def test_deletion_refuses_a_resolution_written_after_the_pool_was_read(
    client, creator_pool, user_repo, pool_repo, pick_repo, monkeypatch
):
    pool, creator = creator_pool
    member, _ = sign_in(user_repo, name="Ben")
    bet = seed_pick(client, pool_repo, pick_repo, member, pool, creator)
    winner = bet["options"][0]["id"]
    delete = pool_repo.delete_pool

    def resolve_first(pool_id, creator_id):
        pool_repo.resolve_bet(pool_id, bet["id"], winner)
        return delete(pool_id, creator_id)

    monkeypatch.setattr(pool_repo, "delete_pool", resolve_first)
    response = client.delete(f"/api/pools/{pool['id']}", headers=creator)

    assert response.status_code == 409
    assert response.get_json() == {"error": "This pool has a resolved bet."}
    assert stored_pool(client, pool, creator)["bets"][0]["resolution"]["winning_outcome_id"] == winner
    assert pick_repo.get(bet["id"], member.id) is not None


def test_deletion_reports_a_pool_deleted_after_it_was_read(client, creator_pool, pool_repo, monkeypatch):
    pool, creator = creator_pool
    delete = pool_repo.delete_pool

    def delete_first(pool_id, creator_id):
        assert delete(pool_id, creator_id)
        return delete(pool_id, creator_id)

    monkeypatch.setattr(pool_repo, "delete_pool", delete_first)
    response = client.delete(f"/api/pools/{pool['id']}", headers=creator)

    assert response.status_code == 404
    assert response.get_json() == {"error": "Pool not found."}
