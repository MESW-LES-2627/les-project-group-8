"""Models for Pools, Bets and their Outcomes."""

from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum

from users.models import User

from .answers import CHOICE_ANSWER, Answer, AnswerStrategy, AnswerType
from .states import (
    LOCKED_POOL,
    OPEN_POOL,
    RESOLVED_BET,
    UNRESOLVED_BET,
    BetState,
    PoolState,
    PoolStatus,
)


class BetPresentation(str, Enum):
    """How a Bet renders its options."""

    RADIO = "radio"
    DROPDOWN = "dropdown"


@dataclass(frozen=True)
class UserSummary:
    """How a pool refers to a user: just enough to display them."""

    id: str
    name: str

    @classmethod
    def of(cls, user: User) -> "UserSummary":
        return cls(id=user.id, name=user.name)


@dataclass(frozen=True)
class Outcome:
    id: str
    label: str


@dataclass(frozen=True)
class NewPool:
    """A validated pool that has not been saved yet."""

    name: str
    description: str
    deadline: datetime
    creator: UserSummary
    decider: UserSummary


@dataclass(frozen=True)
class NewBet:
    statement: str
    options: tuple[str, ...]
    presentation: BetPresentation = BetPresentation.RADIO
    answer_type: AnswerType = AnswerType.CHOICE


@dataclass(frozen=True)
class ChoiceResolution:
    """Resolution of a multiple-choice Bet: the winning Outcome."""

    winning_outcome_id: str


@dataclass(frozen=True)
class TextResolution:
    """Resolution of an open-ended Bet: correctness by Pick ID."""

    judgements: dict[str, bool]


Resolution = ChoiceResolution | TextResolution


@dataclass(frozen=True)
class Bet:
    id: str
    pool_id: str
    statement: str
    options: tuple[Outcome, ...]
    created_at: datetime
    presentation: BetPresentation = BetPresentation.RADIO
    answer_strategy: AnswerStrategy = CHOICE_ANSWER
    resolution: Resolution | None = None

    @property
    def answer_type(self) -> AnswerType:
        return self.answer_strategy.answer_type

    def parse_answer(self, payload: dict) -> Answer:
        """Read this Bet's answer from `payload`, or raise ValidationError."""
        return self.answer_strategy.parse(payload, self)

    @property
    def state(self) -> BetState:
        return UNRESOLVED_BET if self.resolution is None else RESOLVED_BET


@dataclass(frozen=True)
class Pool:
    id: str
    name: str
    description: str
    deadline: datetime
    creator: UserSummary
    decider: UserSummary
    created_at: datetime
    bets: tuple[Bet, ...] = ()

    def state(self, now: datetime | None = None) -> PoolState:
        now = now or datetime.now(timezone.utc)
        return OPEN_POOL if now < self.deadline else LOCKED_POOL

    def status(self, now: datetime | None = None) -> PoolStatus:
        return self.state(now).status

    def find_bet(self, bet_id: str) -> Bet | None:
        return next((bet for bet in self.bets if bet.id == bet_id), None)
