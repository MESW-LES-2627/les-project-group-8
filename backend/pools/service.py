"""Business rules for pools."""

import uuid
from datetime import datetime, timezone

from shared.errors import ConflictError, NotFoundError, ValidationError
from shared.validation import require_json_object, required_text
from users.models import User

from .models import Bet, NewPool, Pool, TextResolution, UserSummary

MAX_NAME_LENGTH = 120
MAX_DESCRIPTION_LENGTH = 500


class PoolService:
    def __init__(self, repository):
        self._repository = repository

    def list_pools(self) -> list[Pool]:
        return self._repository.list_pools()

    def get_pool(self, pool_id) -> Pool:
        pool = self._repository.get_pool(str(pool_id)) if _is_uuid(pool_id) else None
        if pool is None:
            raise NotFoundError("Pool not found.")
        return pool

    def create_pool(self, payload, creator: User) -> Pool:
        """`creator` is the logged-in User; they also become the decider."""
        payload = require_json_object(payload)
        if "creator_id" in payload:
            # The old way of choosing who creates a pool; refused so clients notice it is gone.
            raise ValidationError("Field 'creator_id' is not accepted: the creator is the logged-in user.")
        if "decider_id" in payload:
            raise ValidationError("Field 'decider_id' is not accepted: the creator is also the decider.")
        if any(field in payload for field in ("statement", "options", "presentation", "answer_type", "bets")):
            raise ValidationError("Pools are created empty. Add bets separately.")
        new_pool = parse_new_pool(payload, creator=UserSummary.of(creator))
        return self._repository.create_pool(new_pool)

    def create_bet(self, pool_id, payload, creator: User) -> Bet:
        pool = self.get_pool(pool_id)
        return self._repository.create_bet(pool.id, pool.add_bet(payload, by=creator))

    def publish_resolution(self, resolved: Bet) -> Bet:
        """Save a Bet returned by `Pool.resolve`."""
        if isinstance(resolved.resolution, TextResolution):
            saved = self._repository.resolve_text_bet(resolved.pool_id, resolved.id, resolved.resolution.judgements)
        else:
            saved = self._repository.resolve_bet(resolved.pool_id, resolved.id, resolved.resolution.winning_outcome_id)
        if saved is None:
            raise ConflictError("This bet is already resolved.")
        return saved


def parse_new_pool(payload, creator: UserSummary, now: datetime | None = None) -> NewPool:
    payload = require_json_object(payload)
    return NewPool(
        name=required_text(payload, "name", MAX_NAME_LENGTH),
        description=_description(payload.get("description", "")),
        deadline=_future_deadline(payload.get("deadline"), now or datetime.now(timezone.utc)),
        creator=creator,
        decider=creator,
    )


def _description(raw) -> str:
    if not isinstance(raw, str):
        raise ValidationError("Field 'description' must be a string.")
    description = raw.strip()
    if len(description) > MAX_DESCRIPTION_LENGTH:
        raise ValidationError(f"Field 'description' must be at most {MAX_DESCRIPTION_LENGTH} characters.")
    return description


def _future_deadline(raw, now: datetime) -> datetime:
    if not isinstance(raw, str):
        raise ValidationError("Field 'deadline' must be an ISO-8601 string.")
    try:
        deadline = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        raise ValidationError("Field 'deadline' is not a valid ISO-8601 timestamp.")
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    if deadline <= now:
        raise ValidationError("Field 'deadline' must be in the future.")
    return deadline.astimezone(timezone.utc)


def _is_uuid(value) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except ValueError:
        return False
