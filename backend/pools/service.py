"""Pool use cases: load from the repository, call the Pool, save what it returns."""

import uuid

from shared.errors import ConflictError, NotFoundError
from users.models import User

from .models import Bet, Membership, MembershipStatus, Pool, TextResolution, UserSummary, parse_new_pool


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

    def read_pool(self, pool_id, viewer_id: str | None) -> Pool:
        """The Pool, for a viewer allowed to read all of it; to anyone else it is unknown (US37)."""
        pool = self.get_pool(pool_id)
        if not pool.readable_by(viewer_id):
            raise NotFoundError("Pool not found.")
        return pool

    def create_pool(self, payload, creator: User) -> Pool:
        """`creator` is the logged-in User; they also become the decider."""
        new_pool = parse_new_pool(payload, creator=UserSummary.of(creator))
        return self._repository.create_pool(new_pool)

    def create_bet(self, pool_id, payload, creator: User) -> Bet:
        pool = self.get_pool(pool_id)
        return self._repository.create_bet(pool.id, pool.add_bet(payload, by=creator))

    def request_join(self, pool_id, user: User) -> tuple[Membership, bool]:
        """The User's pending Join request, and whether this call created it.

        Simultaneous submissions can all pass the Pool's check; the database keeps the first, and
        the others read the Pool again and return that row. A request cancelled in between is made
        again, once.
        """
        for _ in range(2):
            pool = self.get_pool(pool_id)
            request = pool.request_join(by=user)
            if request is None:
                return next(item for item in pool.memberships if item.user.id == user.id), False
            saved = self._repository.add_join_request(pool.id, request)
            if saved is not None:
                return saved, True
        raise ConflictError("Your join request changed while it was being sent. Try again.")

    def cancel_request(self, pool_id, user: User) -> None:
        pool = self.get_pool(pool_id)
        pool.cancel_request(by=user)
        self._delete(pool.id, user.id, MembershipStatus.REQUESTED, "Join request not found.")

    def list_requests(self, pool_id, user: User) -> tuple[Membership, ...]:
        return self.get_pool(pool_id).pending_requests(by=user)

    def approve_request(self, pool_id, user_id, creator: User) -> Membership:
        pool = self.get_pool(pool_id)
        approved = pool.approve(str(user_id), by=creator)
        saved = self._repository.approve_join_request(pool.id, approved.user.id)
        if saved is None:
            raise NotFoundError("Join request not found.")
        return saved

    def reject_request(self, pool_id, user_id, creator: User) -> None:
        pool = self.get_pool(pool_id)
        pool.reject(str(user_id), by=creator)
        self._delete(pool.id, str(user_id), MembershipStatus.REQUESTED, "Join request not found.")

    def leave(self, pool_id, user: User) -> None:
        pool = self.get_pool(pool_id)
        pool.leave(by=user)
        self._delete(pool.id, user.id, MembershipStatus.MEMBER, "You are not a member of this pool.")

    def remove_member(self, pool: Pool, user_id: str, creator: User) -> None:
        """End a Member's membership as the Creator; their Picks are the caller's to keep or delete."""
        pool.remove(user_id, by=creator)
        self._delete(pool.id, user_id, MembershipStatus.MEMBER, "Member not found.")

    def _delete(self, pool_id: str, user_id: str, status: MembershipStatus, missing: str) -> None:
        # Another request may have changed the row since the Pool was read.
        if not self._repository.delete_membership(pool_id, user_id, status):
            raise NotFoundError(missing)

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
