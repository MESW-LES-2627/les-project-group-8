"""The list of Pools on home: which Pools, by scope, status and role (US39)."""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from enum import Enum

from shared.errors import ValidationError

from .models import Pool
from .states import PoolStatus


class Scope(str, Enum):
    MINE = "mine"
    EXPLORE = "explore"


class StatusFilter(str, Enum):
    OPEN = "open"
    CLOSED = "closed"
    ALL = "all"


class RoleFilter(str, Enum):
    ALL = "all"
    CREATED = "created"
    JOINED = "joined"


@dataclass(frozen=True)
class PoolListItem:
    """A Pool as the list shows it: no Bets, only how many there are (grilling Q14)."""

    pool: Pool
    bet_count: int


@dataclass(frozen=True)
class PoolQuery:
    """Mine: the Pools the viewer created or is a Member of. Explore: the listed Pools."""

    scope: Scope = Scope.EXPLORE
    status: StatusFilter = StatusFilter.ALL
    role: RoleFilter = RoleFilter.ALL

    def matches(self, pool: Pool, viewer_id: str | None, now: datetime | None = None) -> bool:
        return self._status_matches(pool, now) and self._role_matches(pool, viewer_id)

    def _status_matches(self, pool: Pool, now: datetime | None) -> bool:
        # Closed means past the deadline (grilling Q16).
        if self.status is StatusFilter.ALL:
            return True
        closed = pool.status(now) is not PoolStatus.OPEN
        return closed == (self.status is StatusFilter.CLOSED)

    def _role_matches(self, pool: Pool, viewer_id: str | None) -> bool:
        if self.role is RoleFilter.ALL:
            return True
        created = pool.creator.id == viewer_id
        return created == (self.role is RoleFilter.CREATED)


def parse_pool_query(args: Mapping[str, str]) -> PoolQuery:
    query = PoolQuery(
        scope=_choice(args, "scope", Scope, Scope.EXPLORE),
        status=_choice(args, "status", StatusFilter, StatusFilter.ALL),
        role=_choice(args, "role", RoleFilter, RoleFilter.ALL),
    )
    if query.scope is not Scope.MINE and "role" in args:
        raise ValidationError("Query parameter 'role' needs scope 'mine'.")
    return query


def _choice[E: Enum](args: Mapping[str, str], name: str, kind: type[E], default: E) -> E:
    raw = args.get(name)
    if raw is None:
        return default
    try:
        return kind(raw)
    except ValueError:
        values = [f"'{item.value}'" for item in kind]
        raise ValidationError(f"Query parameter '{name}' must be {', '.join(values[:-1])} or {values[-1]}.")
