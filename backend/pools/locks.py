"""How a request that writes locks the Pool it reads, for the repository to apply (ADR 0012)."""

from enum import Enum


class PoolLock(Enum):
    """Held from before the Pool is read until the request's transaction ends.

    So what the Pool decides is still true when it is saved. A request asks at once for the
    strongest lock it needs, since two that raise a shared one would wait for each other.
    """

    # To save or withdraw a Pick. Members don't wait for each other.
    SHARED = "shared"
    # To change the Pool, its Bets or its Memberships, to resolve a Bet, or to delete a User's Picks.
    EXCLUSIVE = "exclusive"
    # To delete the Pool.
    DELETE = "delete"
