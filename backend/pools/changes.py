"""What an edit changes in a Pool, for the repository to save.

Apart from `models` so that the Pool's states can return it too.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .models import PickVisibility


class _UnsetType:
    """Sentinel for an omitted nullable patch field, distinct from an explicit None."""


UNSET = _UnsetType()


@dataclass(frozen=True)
class PoolChanges:
    """What the Creator changes in a Pool, for the repository to save.

    None keeps the current value for non-nullable fields; `lock_at` and
    `reveal_at` use `UNSET` to keep their value and `None` to clear them
    (US46, US48).
    """

    name: str | None = None
    description: str | None = None
    listed: bool | None = None
    deadline: datetime | None = None
    lock_at: datetime | None | _UnsetType = UNSET
    require_unlocked: bool = False
    pick_visibility: PickVisibility | None = None
    reveal_at: datetime | None | _UnsetType = UNSET
