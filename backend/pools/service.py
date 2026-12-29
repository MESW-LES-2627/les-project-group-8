"""Pool use cases: load from the repository, call the Pool, save what it returns.

A use case that writes locks the Pool as it reads it, and reads the clock only then. No other request
changes the Pool before this one ends, so what the Pool answers still holds when it is saved (ADR 0012).
"""

from shared.clock import Clock
from shared.errors import AuthenticationError, NotFoundError, ValidationError
from shared.validation import require_uuid
from users.models import User

from .listing import PoolListItem, PoolQuery, Scope
from .locks import PoolLock
from .models import Bet, Membership, Pool, TextResolution, UserSummary, new_pool
from .requests import parse_bet_changes, parse_new_bet, parse_new_pool, parse_pool_changes


class PoolService:
    def __init__(self, repository, clock: Clock):
        self._repository = repository
        self._clock = clock

    def list_pools(self, query: PoolQuery, viewer_id: str | None) -> list[PoolListItem]:
        """Home's list (US39, filtered by Creator in US41 and Member in US42); it never holds a Pool the viewer may not read."""
        if query.scope is Scope.MINE and viewer_id is None:
            raise AuthenticationError()
        items = self._repository.list_pools(
            mine_of=viewer_id if query.scope is Scope.MINE else None,
            viewer_id=viewer_id,
            search=query.search,
            creator_id=query.creator,
            member_id=query.member,
        )
        if items is None:
            raise ValidationError("Invalid search pattern")
        now = self._clock()
        return [item for item in items if query.matches(item.pool, viewer_id, now)]

    def get_pool(self, pool_id, lock: PoolLock | None) -> Pool:
        """The Pool. The caller names the lock it needs, or None when it only reads."""
        pool = self._repository.get_pool(require_uuid(pool_id, "Pool not found."), lock)
        if pool is None:
            raise NotFoundError("Pool not found.")
        return pool

    def pick_counts_for_creator(self, pool: Pool, viewer_id: str | None) -> dict[str, int]:
        if viewer_id != pool.creator.id or not pool.bets:
            return {}
        return self._repository.get_pick_counts(pool.id, viewer_id)

    def read_pools(self, pool_ids: set[str], viewer_id: str | None) -> list[Pool]:
        """The Pools among `pool_ids` the viewer may read; the rest are left out, as if unknown (US37)."""
        return [pool for pool in self._repository.get_pools(pool_ids) if pool.readable_by(viewer_id)]

    def read_pool(self, pool_id, viewer_id: str | None, lock: PoolLock | None) -> Pool:
        """The Pool, for a viewer allowed to read all of it; to anyone else it is unknown (US37)."""
        pool = self.get_pool(pool_id, lock)
        if not pool.readable_by(viewer_id):
            raise NotFoundError("Pool not found.")
        return pool

    def create_pool(self, payload, creator: User) -> Pool:
        """`creator` is the logged-in User; they also become the decider."""
        fields = parse_new_pool(payload)
        return self._repository.create_pool(new_pool(fields, creator=UserSummary.of(creator), now=self._clock()))

    def delete_pool(self, pool_id: str, creator: User) -> None:
        """Delete Pool (US52): the Creator's Pool, with its Bets, Outcomes and Picks, while no Bet is resolved."""
        pool = self.get_pool(pool_id, PoolLock.DELETE)
        pool.require_deletion(by=creator)
        self._repository.delete_pool(pool.id)

    def create_bet(self, pool_id, payload, creator: User) -> tuple[Pool, Bet]:
        fields = parse_new_bet(payload)
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        return pool, self._repository.create_bet(pool.id, pool.add_bet(fields, by=creator, now=self._clock()))

    def update_bet(self, bet_id, payload, editor: User) -> Bet:
        """Edit a Bet while it is open (US50); with Picks only statement and presentation change."""
        fields = parse_bet_changes(payload)
        bet_id = require_uuid(bet_id, "Bet not found.")
        pool = self._lock_pool_for_bet(bet_id)
        has_picks = self._repository.get_pick_counts(pool.id, pool.creator.id).get(bet_id, 0) > 0
        changes = pool.bet_changes_from(bet_id, fields, by=editor, now=self._clock(), has_picks=has_picks)
        return self._repository.update_bet(bet_id, changes)

    def delete_bet(self, bet_id: str, creator: User) -> None:
        bet_id = require_uuid(bet_id, "Bet not found.")
        self._lock_pool_for_bet(bet_id).require_bet_deletion(bet_id, by=creator)
        self._repository.delete_bet(bet_id)

    def _lock_pool_for_bet(self, bet_id: str) -> Pool:
        pool = self._repository.get_pool_for_bet(bet_id, PoolLock.EXCLUSIVE)
        if pool is None:
            raise NotFoundError("Bet not found.")
        return pool

    def update_pool(self, pool_id, payload, editor: User) -> Pool:
        """Edit Pool (US45, US46, US49): name, description and listed at any time; deadline and lock_at before it."""
        fields = parse_pool_changes(payload)
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        return self._repository.update_pool(pool.id, pool.changes_from(fields, by=editor, now=self._clock()))

    def close_picking(self, pool_id, creator: User) -> Pool:
        """Close picking now (US45): the deadline becomes `now`, so the Pool is Closed."""
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        return self._repository.update_pool(pool.id, pool.close_picking(by=creator, now=self._clock()))

    def lock_picks(self, pool_id, creator: User) -> Pool:
        """Lock picks now (US46): `lock_at` becomes `now`, so the Pool is Locked."""
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        return self._repository.update_pool(pool.id, pool.lock_picks(by=creator, now=self._clock()))

    def reveal_now(self, pool_id, creator: User) -> Pool:
        """Reveal now (US48): closed Bets reveal at once, open ones at their deadline."""
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        return self._repository.update_pool(pool.id, pool.reveal_now(by=creator, now=self._clock()))

    def request_join(self, pool_id, user: User) -> tuple[Membership, bool]:
        """The User's pending Join request, and whether this call created it.

        Simultaneous submissions run one after the other, so the later ones return the first one's row.
        """
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        request = pool.request_join(by=user, now=self._clock())
        if request is None:
            return pool.memberships.require_pending_request(user.id), False
        return self._repository.add_join_request(pool.id, request), True

    def cancel_request(self, pool_id, user: User) -> None:
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        pool.cancel_request(by=user)
        self._repository.delete_membership(pool.id, user.id)

    def list_requests(self, pool_id, user: User) -> tuple[Membership, ...]:
        return self.get_pool(pool_id, lock=None).pending_requests(by=user)

    def approve_request(self, pool_id, user_id, creator: User) -> Membership:
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        approved = pool.approve(str(user_id), by=creator, now=self._clock())
        return self._repository.approve_join_request(pool.id, approved.user.id)

    def approve_all_requests(self, pool_id, creator: User) -> list[Membership]:
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        pool.approve_all(by=creator, now=self._clock())
        return self._repository.approve_all_join_requests(pool.id)

    def reject_request(self, pool_id, user_id, creator: User) -> None:
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        pool.reject(str(user_id), by=creator)
        self._repository.delete_membership(pool.id, str(user_id))

    def leave(self, pool_id, user: User) -> None:
        pool = self.get_pool(pool_id, PoolLock.EXCLUSIVE)
        pool.leave(by=user)
        self._repository.delete_membership(pool.id, user.id)

    def remove_member(self, pool: Pool, user_id: str, creator: User) -> None:
        """End a Member's membership as the Creator; their Picks are the caller's to keep or delete.

        The caller read `pool` with an exclusive lock.
        """
        pool.remove(user_id, by=creator)
        self._repository.delete_membership(pool.id, user_id)

    def publish_resolution(self, resolved: Bet) -> Bet:
        """Save a Bet returned by `Pool.resolve`, on a Pool the caller read with an exclusive lock."""
        if isinstance(resolved.resolution, TextResolution):
            return self._repository.resolve_text_bet(resolved.id, resolved.resolution.judgements)
        return self._repository.resolve_bet(resolved.id, resolved.resolution.winning_outcome_id)
