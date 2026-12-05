"""Pool use cases: load from the repository, call the Pool, save what it returns."""

import uuid

from shared.errors import ConflictError, NotFoundError
from users.models import User

from .models import Bet, Pool, TextResolution, UserSummary, parse_new_pool


class PoolService:
    def __init__(self, repository):
        self._repository = repository

    def list_pools(self) -> list[Pool]:
        return self._repository.list_pools()

    def get_pool(self, pool_id) -> Pool:
        pool = self._repository.get_pool(str(pool_id)) if _is_uuid(pool_id) else None
        if pool is None:
            raise NotFoundError("Pool not found.")
        return pool

    def create_pool(self, payload, creator: User) -> Pool:
        """`creator` is the logged-in User; they also become the decider."""
        new_pool = parse_new_pool(payload, creator=UserSummary.of(creator))
        return self._repository.create_pool(new_pool)

    def create_bet(self, pool_id, payload, creator: User) -> Bet:
        pool = self.get_pool(pool_id)
        return self._repository.create_bet(pool.id, pool.add_bet(payload, by=creator))

    def publish_resolution(self, resolved: Bet) -> Bet:
        """Save a Bet returned by `Pool.resolve`."""
        if isinstance(resolved.resolution, TextResolution):
            saved = self._repository.resolve_text_bet(resolved.pool_id, resolved.id, resolved.resolution.judgements)
        else:
            saved = self._repository.resolve_bet(resolved.pool_id, resolved.id, resolved.resolution.winning_outcome_id)
        if saved is None:
            raise ConflictError("This bet is already resolved.")
        return saved


def _is_uuid(value) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except ValueError:
        return False
