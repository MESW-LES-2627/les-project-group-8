"""Behavior that depends on a Pool's deadline or a Bet's Resolution."""

from abc import ABC, abstractmethod
from collections.abc import Callable
from enum import Enum

from shared.errors import ConflictError, ValidationError


class PoolStatus(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"


class PicksNotRevealed(ConflictError):
    """Every User's Picks were asked for before the Pool's deadline (US16)."""

    def __init__(self) -> None:
        super().__init__("Picks are hidden until the pool's deadline.")


class PoolState(ABC):
    @property
    @abstractmethod
    def status(self) -> PoolStatus: ...

    @abstractmethod
    def reveal[T](self, picks: Callable[[], T]) -> T: ...

    @abstractmethod
    def require_bet_creation(self) -> None: ...

    @abstractmethod
    def require_pick(self) -> None: ...

    @abstractmethod
    def require_resolution(self) -> None: ...

    @abstractmethod
    def require_join(self) -> None:
        """Join requests and their approval happen only before the deadline (US35)."""


class OpenPoolState(PoolState):
    status = PoolStatus.OPEN

    def reveal[T](self, picks: Callable[[], T]) -> T:
        raise PicksNotRevealed()

    def require_bet_creation(self) -> None:
        pass

    def require_pick(self) -> None:
        pass

    def require_resolution(self) -> None:
        raise ValidationError("This bet cannot be resolved before the pool deadline.")

    def require_join(self) -> None:
        pass


class ClosedPoolState(PoolState):
    status = PoolStatus.CLOSED

    def reveal[T](self, picks: Callable[[], T]) -> T:
        return picks()

    def require_bet_creation(self) -> None:
        raise ValidationError("Bets cannot be added after the pool's deadline.")

    def require_pick(self) -> None:
        raise ValidationError("Picks are closed for this pool.")

    def require_resolution(self) -> None:
        pass

    def require_join(self) -> None:
        raise ConflictError("Join requests are closed for this pool.")


class BetState(ABC):
    @abstractmethod
    def require_pick(self) -> None: ...

    @abstractmethod
    def require_resolution(self) -> None: ...


class UnresolvedBetState(BetState):
    def require_pick(self) -> None:
        pass

    def require_resolution(self) -> None:
        pass


class ResolvedBetState(BetState):
    def require_pick(self) -> None:
        raise ValidationError("Picks are closed for this bet.")

    def require_resolution(self) -> None:
        raise ConflictError("This bet is already resolved.")


OPEN_POOL = OpenPoolState()
CLOSED_POOL = ClosedPoolState()
UNRESOLVED_BET = UnresolvedBetState()
RESOLVED_BET = ResolvedBetState()
