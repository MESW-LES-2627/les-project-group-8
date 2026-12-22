"""In-memory test double for the user repository. Used only by tests, never by the app."""

from dataclasses import replace

from users.models import User


class FakeUserRepository:
    def __init__(self):
        self.users: dict[str, User] = {}

    def add(self, user: User) -> None:
        """Seeds a User, standing in for the sign-up trigger (the real repository has no `add`)."""
        self.users[user.id] = user

    def get(self, user_id: str) -> User | None:
        return self.users.get(user_id)

    def update(
        self,
        user_id: str,
        *,
        name: str | None = None,
        confirm_before_resolution: bool | None = None,
    ) -> User | None:
        user = self.users.get(user_id)
        if user is None:
            return None
        changes: dict[str, object] = {}
        if name is not None:
            changes["name"] = name
        if confirm_before_resolution is not None:
            changes["confirm_before_resolution"] = confirm_before_resolution
        updated = replace(user, **changes)
        self.users[user_id] = updated
        return updated

    def search_by_name(self, text: str, limit: int = 10) -> list[User]:
        matches = [user for user in self.users.values() if text.lower() in user.name.lower()]
        matches.sort(key=lambda user: (user.name.lower(), user.name, user.id))
        return matches[:limit]
