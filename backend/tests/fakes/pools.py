"""In-memory test double for the pool repository. Used only by tests, never by the app.

Pools and Bets are immutable, so a write stores a new Pool in place of the old one,
and a Pool that was read before it stays as it was.
"""

import re
import uuid
from collections.abc import Mapping
from dataclasses import replace
from datetime import datetime, timezone

from picks.models import Pick
from pools.answers import answer_strategy_for
from pools.listing import PoolListItem, PoolSearch
from pools.models import (
    UNSET,
    Bet,
    BetChanges,
    ChoiceResolution,
    Membership,
    MembershipStatus,
    Memberships,
    NewBet,
    NewPool,
    Outcome,
    Pool,
    PoolChanges,
    Resolution,
    TextResolution,
    UserSummary,
    oldest_first,
)
from shared.clock import Clock
from tests.fakes.users import FakeUserRepository


def _name_matcher(search: PoolSearch | None):
    """The real read matches names in Postgres; Python's re stands in for its POSIX dialect,
    compiled up front so a pattern it refuses is refused whatever the Pools."""
    if search is None:
        return lambda name: True
    if search.regex:
        pattern = re.compile(search.text, re.IGNORECASE)
        return lambda name: pattern.search(name) is not None
    return lambda name: search.text.casefold() in name.casefold()


class FakePoolRepository:
    def __init__(self, users: FakeUserRepository):
        self._users = users
        self.pools: list[Pool] = []
        self.picks: dict[tuple[str, str], Pick] = {}

    def list_pools(
        self,
        mine_of: str | None = None,
        viewer_id: str | None = None,
        search: PoolSearch | None = None,
        creator_id: str | None = None,
        member_id: str | None = None,
    ) -> list[PoolListItem] | None:
        try:
            matches = _name_matcher(search)
        except re.error:
            return None  # like Postgres, which refuses the pattern even when no Pool is a candidate
        chosen = [
            pool for pool in reversed(self.pools)
            if (pool.listed if mine_of is None else pool.memberships.membership_of(mine_of) == MembershipStatus.MEMBER)
            and (member_id is None or pool.memberships.membership_of(member_id) == MembershipStatus.MEMBER)
            and matches(pool.name)
            and (creator_id is None or pool.creator.id == creator_id)
        ]
        return [
            PoolListItem(
                self._list_pool(pool, viewer_id),
                len(pool.bets),
                sum(1 for bet in pool.bets if bet.resolution is None),
            )
            for pool in chosen
        ]

    def _list_pool(self, pool: Pool, viewer_id: str | None) -> Pool:
        listed = self._with_current_names(pool)
        return replace(
            listed,
            decider=listed.creator,
            bets=(),
            memberships=replace(
                listed.memberships,
                entries=tuple(item for item in listed.memberships.entries if item.user.id == viewer_id),
            ),
        )

    def get_pool(self, pool_id: str) -> Pool | None:
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        return self._with_current_names(pool) if pool is not None else None

    def get_pick_counts(self, pool_id: str, creator_id: str) -> dict[str, int]:
        pool = self.get_pool(pool_id)
        if pool is None or pool.creator.id != creator_id:
            return {}
        return {bet.id: sum(pick.bet_id == bet.id for pick in self.picks.values()) for bet in pool.bets}

    def get_pool_for_bet(self, bet_id: str) -> Pool | None:
        for pool in self.pools:
            bet = pool.find_bet(bet_id)
            if bet is not None:
                return self._with_current_names(replace(pool, bets=(bet,)))
        return None

    def get_pools(self, pool_ids: set[str]) -> list[Pool]:
        return [self._with_current_names(pool) for pool in self.pools if pool.id in pool_ids]

    def _with_current_names(self, pool: Pool) -> Pool:
        """Mirrors the real read in joining `users`, so it sees a renamed User."""
        return replace(
            pool,
            decider=self._current_user(pool.decider),
            memberships=Memberships(
                creator=self._current_user(pool.creator),
                entries=tuple(
                    replace(item, user=self._current_user(item.user)) for item in pool.memberships.entries
                ),
            ),
        )

    def _store(self, changed: Pool) -> None:
        self.pools = [changed if pool.id == changed.id else pool for pool in self.pools]

    def _store_bet(self, pool: Pool, changed: Bet) -> None:
        self._store(replace(pool, bets=tuple(changed if bet.id == changed.id else bet for bet in pool.bets)))

    def _current_user(self, summary: UserSummary) -> UserSummary:
        user = self._users.get(summary.id)
        return UserSummary.of(user) if user is not None else summary

    def create_pool(
        self,
        new_pool: NewPool,
    ) -> Pool:
        pool = Pool(
            id=str(uuid.uuid4()),
            name=new_pool.name,
            description=new_pool.description,
            deadline=new_pool.deadline,
            lock_at=new_pool.lock_at,
            pick_visibility=new_pool.pick_visibility,
            reveal_at=new_pool.reveal_at,
            decider=new_pool.decider,
            created_at=datetime.now(timezone.utc),
            listed=new_pool.listed,
            # The database trigger makes the Creator a Member (ADR 0011).
            memberships=Memberships(
                new_pool.creator,
                (Membership(new_pool.creator, MembershipStatus.MEMBER, datetime.now(timezone.utc)),),
            ),
        )
        self.pools.append(pool)
        return pool

    def update_pool(self, pool_id: str, changes: PoolChanges, now: datetime) -> Pool | None:
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        # Like the real update, deadline and lock changes are saved only while the stored deadline is after `now`.
        changes_timing = changes.deadline is not None or changes.lock_at is not UNSET
        if pool is None or (changes_timing and pool.deadline <= now):
            return None
        if changes.require_unlocked and pool.lock_at is not None and pool.lock_at <= now:
            return None
        if changes.deadline is not None and changes.lock_at is UNSET and pool.lock_at is not None and pool.lock_at > changes.deadline:
            return None
        if isinstance(changes.lock_at, datetime) and changes.deadline is None and pool.deadline < changes.lock_at:
            return None
        if changes_timing or changes.pick_visibility is not None or changes.reveal_at is not UNSET:
            proposed = replace(
                pool,
                deadline=changes.deadline if changes.deadline is not None else pool.deadline,
                pick_visibility=changes.pick_visibility or pool.pick_visibility,
                reveal_at=pool.reveal_at if changes.reveal_at is UNSET else changes.reveal_at,
            )
            if any(pool.bet_revealed(bet, now) and not proposed.bet_revealed(bet, now) for bet in pool.bets):
                return None
        values = {
            field: getattr(changes, field)
            for field in ("name", "description", "listed", "deadline", "pick_visibility")
            if getattr(changes, field) is not None
        }
        values |= {
            field: getattr(changes, field)
            for field in ("lock_at", "reveal_at")
            if getattr(changes, field) is not UNSET
        }
        self._store(replace(pool, **values))
        return self.get_pool(pool_id)

    def delete_pool(self, pool_id: str, creator_id: str) -> bool:
        pool = next((pool for pool in self.pools if pool.id == pool_id and pool.creator.id == creator_id), None)
        if pool is None or not pool.can_delete:
            return False
        bet_ids = {bet.id for bet in pool.bets}
        for key in [key for key in self.picks if key[0] in bet_ids]:
            del self.picks[key]
        self.pools.remove(pool)
        return True

    def _is_open(self, pool_id: str, clock: Clock) -> bool:
        """Like the real writes, which read the clock once they hold the Pool's row lock."""
        return any(pool.id == pool_id and clock() < (pool.lock_at or pool.deadline) for pool in self.pools)

    def add_join_request(self, pool_id: str, request: Membership, clock: Clock) -> Membership | None:
        if not self._is_open(pool_id, clock):
            return None
        # Like ON CONFLICT DO NOTHING on the (pool_id, user_id) key.
        if any(self._find(pool_id, request.user.id, status) for status in MembershipStatus):
            return None
        saved = replace(request, created_at=datetime.now(timezone.utc))
        self._update(pool_id, lambda items: items + (saved,))
        return saved

    def approve_join_request(self, pool_id: str, user_id: str, clock: Clock) -> Membership | None:
        found = self._find(pool_id, user_id, MembershipStatus.REQUESTED)
        if found is None or not self._is_open(pool_id, clock):
            return None
        approved = replace(found, status=MembershipStatus.MEMBER)
        self._update(pool_id, lambda items: tuple(approved if item is found else item for item in items))
        return approved

    def approve_all_join_requests(self, pool_id: str, clock: Clock) -> list[Membership] | None:
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        if pool is None or not self._is_open(pool_id, clock):
            return None
        approved: list[Membership] = []
        updated: list[Membership] = []
        for item in pool.memberships.entries:
            if item.status == MembershipStatus.REQUESTED:
                member = replace(item, status=MembershipStatus.MEMBER)
                updated.append(member)
                approved.append(replace(member, user=self._current_user(item.user)))
            else:
                updated.append(item)
        self._store(replace(pool, memberships=replace(pool.memberships, entries=tuple(updated))))
        return oldest_first(approved)

    def delete_membership(self, pool_id: str, user_id: str, status: MembershipStatus) -> bool:
        found = self._find(pool_id, user_id, status)
        if found is not None:
            self._update(pool_id, lambda items: tuple(item for item in items if item is not found))
        return found is not None

    def _find(self, pool_id: str, user_id: str, status: MembershipStatus) -> Membership | None:
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        memberships = pool.memberships.entries if pool is not None else ()
        return next((m for m in memberships if m.user.id == user_id and m.status == status), None)

    def _update(self, pool_id: str, change) -> None:
        for pool in self.pools:
            if pool.id == pool_id:
                self._store(
                    replace(pool, memberships=replace(pool.memberships, entries=change(pool.memberships.entries)))
                )

    def create_bet(
        self,
        pool_id: str,
        new_bet: NewBet,
        clock: Clock,
    ) -> Bet | None:
        if not self._is_open(pool_id, clock):
            return None
        bet = Bet(
            id=str(uuid.uuid4()),
            pool_id=pool_id,
            statement=new_bet.statement,
            options=tuple(
                Outcome(id=str(uuid.uuid4()), label=label)
                for label in new_bet.options
            ),
            created_at=datetime.now(timezone.utc),
            presentation=new_bet.presentation,
            answer_strategy=answer_strategy_for(new_bet.answer_type),
        )
        for pool in self.pools:
            if pool.id == pool_id:
                self._store(replace(pool, bets=pool.bets + (bet,)))
                return bet
        raise AssertionError("Cannot seed a bet without its pool.")

    def update_bet(self, pool_id: str, bet_id: str, changes: BetChanges, clock: Clock) -> Bet | None:
        now = clock()
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        if pool is None or pool.deadline <= now:
            return None
        bet = pool.find_bet(bet_id)
        if bet is None or bet.resolution is not None:
            return None
        if changes.expected_answer_type is not None and bet.answer_type != changes.expected_answer_type:
            return None
        if changes.changes_structure and (
            now >= (pool.lock_at or pool.deadline)
            or any(pick.bet_id == bet_id for pick in self.picks.values())
        ):
            return None
        if changes.statement is not None:
            bet = replace(bet, statement=changes.statement)
        if changes.answer_type is not None:
            bet = replace(bet, answer_strategy=answer_strategy_for(changes.answer_type))
        if changes.presentation is not None:
            bet = replace(bet, presentation=changes.presentation)
        if changes.options is not None:
            bet = replace(bet, options=tuple(Outcome(id=str(uuid.uuid4()), label=label) for label in changes.options))
        self._store_bet(pool, bet)
        return bet

    def resolve_bet(self, pool_id: str, bet_id: str, winning_outcome_id: str) -> Bet | None:
        return self._write_resolution(pool_id, bet_id, ChoiceResolution(winning_outcome_id))

    def delete_unresolved_bet(self, pool_id: str, bet_id: str) -> bool:
        for pool in self.pools:
            bet = pool.find_bet(bet_id) if pool.id == pool_id else None
            if bet is not None and bet.resolution is None:
                self._store(replace(pool, bets=tuple(item for item in pool.bets if item.id != bet_id)))
                for key in [key for key in self.picks if key[0] == bet_id]:
                    del self.picks[key]
                return True
        return False

    def resolve_text_bet(self, pool_id: str, bet_id: str, judgements: Mapping[str, bool]) -> Bet | None:
        return self._write_resolution(pool_id, bet_id, TextResolution(judgements))

    def _write_resolution(self, pool_id: str, bet_id: str, resolution: Resolution) -> Bet | None:
        for pool in self.pools:
            bet = pool.find_bet(bet_id) if pool.id == pool_id else None
            # Like the real update, which only matches a row with `resolved = false`.
            if bet is not None and bet.resolution is None:
                resolved = replace(bet, resolution=resolution)
                self._store_bet(pool, resolved)
                return resolved
        return None
