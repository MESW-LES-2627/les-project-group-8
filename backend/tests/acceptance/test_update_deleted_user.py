"""Updating a User whose Account is deleted while the request runs."""

import pytest

from tests.acceptance.steps import sign_in


@pytest.mark.no_ac("API convention: 404 when the User is deleted between the login check and the update")
def test_updating_a_user_deleted_during_the_request_is_not_found(client, user_repo, monkeypatch):
    # Given I am logged in, and my User is deleted right after the login check reads it
    ana, headers = sign_in(user_repo, name="Ana")
    monkeypatch.setattr(user_repo, "get", lambda user_id: user_repo.users.pop(user_id, None))

    # When I rename myself
    response = client.patch("/api/me", json={"name": "Ana Maria"}, headers=headers)

    # Then the User is not found, and the update does not bring it back
    assert response.status_code == 404
    assert response.get_json() == {"error": "User not found."}
    assert ana.id not in user_repo.users
