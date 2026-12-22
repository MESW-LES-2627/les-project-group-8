"""Pick rules the story tests leave out (#747): a Pool without Bets, and a Pool that changed mid-withdrawal."""

from datetime import datetime, timedelta, timezone

import pytest

from pools.models import PoolChanges
from tests.acceptance.steps import create_bet, create_pool, join, pick_payload, sign_in


@pytest.mark.no_ac("empty state: a Pool without Bets has no Picks, so it lists no former Members")
def test_a_pool_without_bets_lists_no_former_members(client, user_repo):
    # Given a Pool without Bets, which Bruno joined and left
    _, ana_headers = sign_in(user_repo, name="Ana")
    bruno, bruno_headers = sign_in(user_repo, name="Bruno")
    pool = create_pool(client, ana_headers)
    join(client, pool, ana_headers, bruno, bruno_headers)
    left = client.delete(f"/api/pools/{pool['id']}/members/me", headers=bruno_headers)
    assert left.status_code == 204

    # When the Creator lists former Members
    listed = client.get(f"/api/pools/{pool['id']}/former-members", headers=ana_headers)

    # Then the list is empty: Bruno has no Picks here
    assert (listed.status_code, listed.get_json()) == (200, [])


@pytest.mark.no_ac("race guard: a Pool that locked and reopened during the withdrawal asks to try again")
def test_withdraw_asks_to_try_again_when_the_pool_locked_and_reopened_meanwhile(
    client, user_repo, pool_repo, pick_repo, clock, monkeypatch
):
    # Given a saved Pick, and a Creator who locks Picks just before the delete and unlocks them just after
    clock.now = datetime.now(timezone.utc)
    _, headers = sign_in(user_repo)
    pool = create_pool(client, headers)
    bet = create_bet(client, pool["id"], headers)
    path = f"/api/pools/{pool['id']}/bets/{bet['id']}/picks"
    saved = client.post(path, headers=headers, json=pick_payload(bet["options"][0]["id"]))
    assert saved.status_code == 201
    withdraw = pick_repo.withdraw_pick

    def locked_meanwhile(pool_id, bet_id, user_id, at):
        clock.now += timedelta(seconds=1)
        assert pool_repo.update_pool(pool_id, PoolChanges(lock_at=clock.now), clock.now) is not None
        deleted = withdraw(pool_id, bet_id, user_id, at)
        assert pool_repo.update_pool(pool_id, PoolChanges(lock_at=None), clock.now) is not None
        return deleted

    with monkeypatch.context() as race:
        race.setattr(pick_repo, "withdraw_pick", locked_meanwhile)

        # When the Member withdraws
        refused = client.delete(f"{path}/me", headers=headers)

    # Then it is refused and the Pick is kept, and trying again works
    assert refused.status_code == 409
    assert refused.get_json() == {"error": "This pool changed while your pick was being withdrawn. Try again."}
    assert client.get(f"/api/pools/{pool['id']}/picks", headers=headers).get_json()["picks"] == [saved.get_json()]
    assert client.delete(f"{path}/me", headers=headers).status_code == 204
