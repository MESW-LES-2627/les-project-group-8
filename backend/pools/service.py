"""Business rules for pools."""

import uuid
from datetime import datetime, timezone

from shared.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
from shared.validation import require_json_object, required_text
from users.models import User

from .models import AnswerType, Bet, BetPresentation, NewBet, NewPool, Pool, UserSummary

MAX_NAME_LENGTH = 120
MAX_DESCRIPTION_LENGTH = 500
MAX_STATEMENT_LENGTH = 500
MIN_OPTIONS = 2
MAX_OPTIONS = 10
MAX_OPTION_LENGTH = 100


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
        if pool.creator.id != creator.id:
            raise ForbiddenError("Only the pool's creator can add bets.")
        pool.state().require_bet_creation()
        payload = require_json_object(payload)
        for field in ("pool_id", "deadline", "creator_id", "decider_id", "winning_outcome_id", "text_resolved"):
            if field in payload:
                raise ValidationError(f"Field '{field}' is not accepted when adding a bet.")
        return self._repository.create_bet(pool.id, parse_new_bet(payload))

    def resolve_bet(self, pool_id, bet_id, payload, user: User) -> Bet:
        pool = self.get_pool(pool_id)
        bet = pool.find_bet(str(bet_id))
        if bet is None:
            raise NotFoundError("Bet not found.")
        if pool.decider.id != user.id:
            raise ForbiddenError("Only the pool's decider can resolve its bets.")
        bet.state.require_resolution()
        pool.state().require_resolution()

        payload = require_json_object(payload)
        if bet.answer_type == AnswerType.TEXT:
            if "winning_outcome_id" in payload:
                raise ValidationError("Field 'winning_outcome_id' is not accepted for a text bet.")
            judgements = payload.get("judgements")
            if not isinstance(judgements, dict) or not judgements or not all(
                _is_uuid(pick_id) and isinstance(value, bool)
                for pick_id, value in judgements.items()
            ):
                raise ValidationError("Provide at least one judgement mapping a Pick ID to a boolean.")
            return self._repository.resolve_text_bet(pool.id, bet.id, judgements)

        if "judgements" in payload:
            raise ValidationError("Field 'judgements' is not accepted for a multiple-choice bet.")
        outcome_id = payload.get("winning_outcome_id")
        if not isinstance(outcome_id, str) or outcome_id not in {
            option.id for option in bet.options
        }:
            raise ValidationError("Field 'winning_outcome_id' must be one of the bet's options.")

        resolved = self._repository.resolve_bet(pool.id, bet.id, outcome_id)
        if resolved is None:
            # The Bet was there when it was read, so a missing row means another
            # request wrote the winner between that read and this update.
            raise ConflictError("This bet is already resolved.")
        return resolved


def parse_new_pool(payload, creator: UserSummary, now: datetime | None = None) -> NewPool:
    payload = require_json_object(payload)
    return NewPool(
        name=required_text(payload, "name", MAX_NAME_LENGTH),
        description=_description(payload.get("description", "")),
        deadline=_future_deadline(payload.get("deadline"), now or datetime.now(timezone.utc)),
        creator=creator,
        decider=creator,
    )


def parse_new_bet(payload) -> NewBet:
    payload = require_json_object(payload)
    statement = required_text(payload, "statement", MAX_STATEMENT_LENGTH)
    answer_type = _answer_type(payload.get("answer_type"))
    if answer_type == AnswerType.TEXT:
        for field in ("options", "presentation"):
            if field in payload:
                raise ValidationError(f"Field '{field}' is not accepted for a text bet.")
        return NewBet(statement=statement, options=(), answer_type=answer_type)
    return NewBet(
        statement=statement,
        options=_options(payload.get("options")),
        presentation=_presentation(payload.get("presentation")),
        answer_type=answer_type,
    )


def _description(raw) -> str:
    if not isinstance(raw, str):
        raise ValidationError("Field 'description' must be a string.")
    description = raw.strip()
    if len(description) > MAX_DESCRIPTION_LENGTH:
        raise ValidationError(f"Field 'description' must be at most {MAX_DESCRIPTION_LENGTH} characters.")
    return description


def _options(raw) -> tuple[str, ...]:
    error = ValidationError(
        f"A bet must have between {MIN_OPTIONS} and {MAX_OPTIONS} unique, non-empty options."
    )
    if not isinstance(raw, list) or not MIN_OPTIONS <= len(raw) <= MAX_OPTIONS:
        raise error
    if not all(isinstance(option, str) and option.strip() for option in raw):
        raise error
    options = tuple(option.strip() for option in raw)
    if any(len(option) > MAX_OPTION_LENGTH for option in options):
        raise ValidationError(f"Each option must be at most {MAX_OPTION_LENGTH} characters.")
    if len({option.casefold() for option in options}) != len(options):
        raise error
    return options


def _answer_type(raw) -> AnswerType:
    if raw is None:
        return AnswerType.CHOICE
    if not isinstance(raw, str) or raw.lower() not in {item.value for item in AnswerType}:
        raise ValidationError("Field 'answer_type' must be 'choice' or 'text'.")
    return AnswerType(raw.lower())


def _presentation(raw) -> BetPresentation:
    if raw is None:
        return BetPresentation.RADIO
    if not isinstance(raw, str) or raw.lower() not in {item.value for item in BetPresentation}:
        raise ValidationError("Field 'presentation' must be 'radio' or 'dropdown'.")
    return BetPresentation(raw.lower())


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
