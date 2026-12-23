"""Plain data for the picks module."""

from dataclasses import dataclass
from datetime import datetime

from pools.answers import Answer
from users.models import User


@dataclass(frozen=True)
class Pick:
    """One participant's answer to one Bet."""

    id: str
    bet_id: str
    user_id: str
    answer: Answer
    created_at: datetime
    user: User


@dataclass(frozen=True)
class VisiblePick:
    """A Pick as one viewer sees it, with what the Pool lets them know about it.

    `is_correct` is the published judgement of a text Pick (US33), and
    `results_at_reveal` says that a result exists but is still hidden (US48).
    """

    pick: Pick
    is_correct: bool | None = None
    former_member: bool = False
    results_at_reveal: bool = False


@dataclass(frozen=True)
class FormerMember:
    """A User with Picks in a Pool who is no longer its Member (US38)."""

    user: User
    picks: int
