"""Public JSON representation of Pools and Bets."""

from datetime import datetime, timezone

from .models import Bet, ChoiceResolution, Pool, Resolution, TextResolution, UserSummary


def pool_to_json(pool: Pool) -> dict:
    return {
        "id": pool.id,
        "name": pool.name,
        "description": pool.description,
        "deadline": _utc_iso(pool.deadline),
        "status": pool.status().value,
        "creator": _user_to_json(pool.creator),
        "decider": _user_to_json(pool.decider),
        "bets": [bet_to_json(bet) for bet in pool.bets],
        "created_at": _utc_iso(pool.created_at),
    }


def bet_to_json(bet: Bet) -> dict:
    return {
        "id": bet.id,
        "pool_id": bet.pool_id,
        "statement": bet.statement,
        "answer_type": bet.answer_type.value,
        "presentation": bet.presentation.value,
        "resolution": _resolution_to_json(bet.resolution),
        "winning_outcome_id": (
            bet.resolution.winning_outcome_id if isinstance(bet.resolution, ChoiceResolution) else None
        ),
        "options": [{"id": option.id, "label": option.label} for option in bet.options],
        "created_at": _utc_iso(bet.created_at),
    }


def _resolution_to_json(resolution: Resolution | None) -> dict | None:
    if isinstance(resolution, ChoiceResolution):
        return {"type": "choice", "winning_outcome_id": resolution.winning_outcome_id}
    if isinstance(resolution, TextResolution):
        return {"type": "text"}
    return None


def _user_to_json(user: UserSummary) -> dict:
    return {"id": user.id, "name": user.name}


def _utc_iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
