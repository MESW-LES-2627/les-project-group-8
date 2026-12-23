"""Pick rules the story tests leave out (#747): a Pool without Bets."""

import pytest

from tests.acceptance.steps import create_pool, join, sign_in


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
