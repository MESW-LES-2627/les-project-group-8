"""Plain data for the scores module."""

from dataclasses import dataclass


@dataclass
class LeaderboardEntry:
    user_id: str
    user_name: str
    wins: int = 0
    losses: int = 0
    rank: int = 0


@dataclass(frozen=True)
class RecordPool:
    """A Pool the user chose to include in a combined Record."""

    id: str
    name: str


@dataclass
class UserRecord:
    """A User's wins and losses over the resolved Bets in the selected Pools."""

    user_id: str
    user_name: str
    pools: tuple[RecordPool, ...]
    wins: int = 0
    losses: int = 0
