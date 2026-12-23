"""In-memory test double for the pick repository. Used only by tests, never by the app."""

import uuid
from dataclasses import replace
from datetime import datetime, timezone

from picks.models import Pick
from pools.answers import Answer, TextAnswer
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

    def text_pick_ids_for_resolution(self, bet_id: str) -> set[str]:
        return {pick.id for pick in self.list_all_picks((bet_id,)) if isinstance(pick.answer, TextAnswer)}

    def lock_member(self, pool_id: str, user_id: str) -> None:
        """Requests run one at a time here, so there is nothing to lock."""

    def create_or_replace(self, bet_id: str, user_id: str, answer: Answer) -> Pick:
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
