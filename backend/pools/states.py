"""Behavior that depends on a Pool's deadline or a Bet's Resolution."""

from abc import ABC, abstractmethod
from enum import Enum

from shared.errors import ConflictError, ValidationError


class PoolStatus(str, Enum):
    OPEN = "OPEN"
    LOCKED = "LOCKED"


class PoolState(ABC):
    @property
    @abstractmethod
    def status(self) -> PoolStatus: ...

    @property
    @abstractmethod
    def picks_are_public(self) -> bool: ...

    @abstractmethod
    def require_bet_creation(self) -> None: ...

    @abstractmethod
    def require_pick(self) -> None: ...

    @abstractmethod
    def require_resolution(self) -> None: ...


class OpenPoolState(PoolState):
    status = PoolStatus.OPEN
    picks_are_public = False

    def require_bet_creation(self) -> None:
        pass

    def require_pick(self) -> None:
        pass

    def require_resolution(self) -> None:
        raise ValidationError("This bet cannot be resolved before the pool deadline.")


class LockedPoolState(PoolState):
    status = PoolStatus.LOCKED
    picks_are_public = True

    def require_bet_creation(self) -> None:
        raise ValidationError("Bets cannot be added after the pool's deadline.")

    def require_pick(self) -> None:
        raise ValidationError("Picks are closed for this pool.")

    def require_resolution(self) -> None:
        pass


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
LOCKED_POOL = LockedPoolState()
UNRESOLVED_BET = UnresolvedBetState()
RESOLVED_BET = ResolvedBetState()
