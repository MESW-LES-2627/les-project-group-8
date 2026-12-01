"""In-memory test doubles for the repositories. Used only by tests, never by the app."""

import uuid
from dataclasses import replace
from datetime import datetime, timezone

from picks.models import Answer, Pick
from pools.models import (
    Bet,
    ChoiceResolution,
    NewBet,
    NewPool,
    Outcome,
    Pool,
    TextResolution,
    UserSummary,
)
from shared.errors import NotFoundError, ValidationError
from users.models import User


class FakeUserRepository:
    def __init__(self):
        self.users: dict[str, User] = {}

    def add(self, user: User) -> None:
        """Seeds a User, standing in for the sign-up trigger (the real repository has no `add`)."""
        self.users[user.id] = user

    def get(self, user_id: str) -> User | None:
        return self.users.get(user_id)

    def update_name(self, user_id: str, name: str) -> User | None:
        user = self.users.get(user_id)
        if user is None:
            return None
        updated = replace(user, name=name)
        self.users[user_id] = updated
        return updated


class FakePoolRepository:
    def __init__(self, users: FakeUserRepository, picks: "FakePickRepository"):
        self._users = users
        self._picks = picks
        self.pools: list[Pool] = []

    def list_pools(self) -> list[Pool]:
        return [self._with_current_names(pool) for pool in reversed(self.pools)]

    def get_pool(self, pool_id: str) -> Pool | None:
        pool = next((pool for pool in self.pools if pool.id == pool_id), None)
        return self._with_current_names(pool) if pool is not None else None

    def _with_current_names(self, pool: Pool) -> Pool:
        """Mirrors the real read, which joins `users` and so sees a renamed User."""
        return replace(
            pool,
            creator=self._current_user(pool.creator),
            decider=self._current_user(pool.decider),
        )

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
            creator=new_pool.creator,
            decider=new_pool.decider,
            created_at=datetime.now(timezone.utc),
        )
        self.pools.append(pool)
        return pool

    def create_bet(
        self,
        pool_id: str,
        new_bet: NewBet,
    ) -> Bet:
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
            answer_type=new_bet.answer_type,
        )
        for index, pool in enumerate(self.pools):
            if pool.id == pool_id:
                self.pools[index] = replace(pool, bets=pool.bets + (bet,))
                return bet
        raise AssertionError("Cannot seed a bet without its pool.")

    def resolve_bet(self, pool_id: str, bet_id: str, winning_outcome_id: str) -> Bet | None:
        for index, pool in enumerate(self.pools):
            if pool.id == pool_id:
                bet = pool.find_bet(bet_id)
                if bet is None:
                    return None
                if bet.resolution is not None:
                    # Mirrors the repository's update ... where resolved is false.
                    return None
                resolved = replace(bet, resolution=ChoiceResolution(winning_outcome_id=winning_outcome_id))
                self._replace_bet(index, resolved)
                return resolved
        return None

    def resolve_text_bet(self, pool_id: str, bet_id: str, judgements: dict[str, bool]) -> Bet:
        for index, pool in enumerate(self.pools):
            bet = pool.find_bet(bet_id) if pool.id == pool_id else None
            if bet is not None:
                bet.state.require_resolution()
                pool.state().require_resolution()
                self._picks.apply_judgements(bet_id, judgements)
                resolved = replace(bet, resolution=TextResolution())
                self._replace_bet(index, resolved)
                return resolved
        raise NotFoundError("Bet not found.")

    def _replace_bet(self, index: int, bet: Bet) -> None:
        pool = self.pools[index]
        self.pools[index] = replace(
            pool, bets=tuple(bet if item.id == bet.id else item for item in pool.bets),
        )


class FakePickRepository:
    def __init__(self, users: FakeUserRepository):
        self._users = users
        self.picks: dict[tuple[str, str], Pick] = {}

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

    def apply_judgements(self, bet_id: str, judgements: dict[str, bool]) -> None:
        picks = self.list_all_picks((bet_id,))
        if judgements.keys() != {pick.id for pick in picks}:
            raise ValidationError("Classify every answer to this bet.")
        for pick in picks:
            self.picks[(bet_id, pick.user_id)] = replace(pick, is_correct=judgements[pick.id])

    def create_or_replace(
        self,
        bet_id: str,
        user_id: str,
        answer: Answer,
    ) -> Pick:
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
