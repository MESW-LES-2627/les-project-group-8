"""In-memory test double for the pick repository. Used only by tests, never by the app."""

import uuid
from dataclasses import replace
from datetime import datetime, timezone

from picks.models import Pick
from pools.answers import Answer, AnswerType, ChoiceAnswer, TextAnswer
from pools.models import Bet, MembershipStatus
from shared.clock import Clock
from tests.fakes.pools import FakePoolRepository
from tests.fakes.users import FakeUserRepository


class FakePickRepository:
    def __init__(self, users: FakeUserRepository, pools: FakePoolRepository):
        self._users = users
        self._pools = pools
        self.picks = pools.picks

    def pool_ids_with_picks(self, user_id: str) -> set[str]:
        """Like the real read, which joins each Pick to its Bet for the Pool id."""
        pool_of_bet = {bet.id: pool.id for pool in self._pools.pools for bet in pool.bets}
        return {pool_of_bet[pick.bet_id] for pick in self.picks.values() if pick.user_id == user_id}

    def get(
        self,
        bet_id: str,
        user_id: str,
    ) -> Pick | None:
        return self.picks.get((bet_id, user_id))

    def list_user_picks(
        self,
        bet_ids: tuple[str, ...],
        user_id: str,
    ) -> list[Pick]:
        return [pick for pick in self.list_all_picks(bet_ids) if pick.user_id == user_id]

    def list_all_picks(
        self,
        bet_ids: tuple[str, ...],
    ) -> list[Pick]:
        return [
            replace(pick, user=self._users.get(pick.user_id))
            for pick in self.picks.values()
            if pick.bet_id in bet_ids
        ]

    def delete_user_picks(self, bet_ids: tuple[str, ...], user_id: str) -> int:
        doomed = [key for key, pick in self.picks.items() if pick.bet_id in bet_ids and pick.user_id == user_id]
        for key in doomed:
            del self.picks[key]
        return len(doomed)

    def text_pick_ids_for_resolution(self, bet_id: str) -> tuple[set[str], int]:
        picks = self.list_all_picks((bet_id,))
        return {pick.id for pick in picks if isinstance(pick.answer, TextAnswer)}, len(picks)

    def withdraw_pick(self, pool_id: str, bet_id: str, user_id: str, clock: Clock) -> bool | None:
        pool = next((pool for pool in self._pools.pools if pool.id == pool_id), None)
        if pool is None or clock() >= (pool.lock_at or pool.deadline):
            return None
        bet = pool.find_bet(bet_id)
        if bet is None or bet.resolution is not None or pool.memberships.membership_of(user_id) != MembershipStatus.MEMBER:
            return None
        return bool(self.delete_user_picks((bet_id,), user_id))

    def create_or_replace(
        self,
        bet_id: str,
        user_id: str,
        answer: Answer,
        clock: Clock,
    ) -> Pick | None:
        for pool in self._pools.pools:
            bet = pool.find_bet(bet_id)
            if bet is not None:
                break
        else:
            return None
        if clock() >= (pool.lock_at or pool.deadline) or bet.resolution is not None or not _fits(bet, answer):
            return None
        if pool.memberships.membership_of(user_id) != MembershipStatus.MEMBER:
            return None
        key = (bet_id, user_id)
        existing = self.picks.get(key)
        pick = (
            replace(existing, answer=answer)
            if existing
            else Pick(
                id=str(uuid.uuid4()),
                bet_id=bet_id,
                user_id=user_id,
                answer=answer,
                created_at=datetime.now(timezone.utc),
                user=self._users.get(user_id),
            )
        )
        self.picks[key] = pick
        return pick


def _fits(bet: Bet, answer: Answer) -> bool:
    match answer:
        case ChoiceAnswer(outcome_id):
            return bet.answer_type == AnswerType.CHOICE and any(option.id == outcome_id for option in bet.options)
        case TextAnswer():
            return bet.answer_type == AnswerType.TEXT
    return False
