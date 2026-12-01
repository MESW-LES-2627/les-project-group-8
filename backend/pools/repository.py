"""Database access for pools, using supabase-py. Rows are mapped to dataclasses by hand."""

from datetime import datetime

from postgrest.exceptions import APIError

from shared.errors import ConflictError, NotFoundError, ValidationError

from .models import (
    AnswerType,
    Bet,
    BetPresentation,
    ChoiceResolution,
    NewBet,
    NewPool,
    Outcome,
    Pool,
    Resolution,
    TextResolution,
    UserSummary,
)

_BET_COLUMNS = (
    "id, pool_id, statement, winning_outcome_id, created_at, presentation, answer_type, resolved,"
    " outcomes!outcomes_bet_id_fkey(id, label, position)"
)

_POOL_COLUMNS = (
    "id, name, description, deadline, created_at,"
    " creator:users!creator_id(id, name),"
    " decider:users!decider_id(id, name),"
    f" bets({_BET_COLUMNS})"
)


class SupabasePoolRepository:
    def __init__(self, client):
        self._db = client

    def list_pools(self) -> list[Pool]:
        rows = (
            self._db.table("pools")
            .select(_POOL_COLUMNS)
            .order("created_at", desc=True)
            .execute()
            .data
        )
        return [_to_pool(row) for row in rows]

    def get_pool(self, pool_id: str) -> Pool | None:
        rows = self._db.table("pools").select(_POOL_COLUMNS).eq("id", pool_id).execute().data
        return _to_pool(rows[0]) if rows else None

    def create_pool(self, new_pool: NewPool) -> Pool:
        pool_id = self._db.table("pools").insert({
            "name": new_pool.name,
            "description": new_pool.description,
            "deadline": new_pool.deadline.isoformat(),
            "creator_id": new_pool.creator.id,
            "decider_id": new_pool.decider.id,
        }).execute().data[0]["id"]

        row = (
            self._db.table("pools")
            .select(_POOL_COLUMNS)
            .eq("id", pool_id)
            .single()
            .execute()
            .data
        )
        return _to_pool(row)

    def resolve_bet(self, pool_id: str, bet_id: str, winning_outcome_id: str) -> Bet | None:
        rows = (
            self._db.table("bets")
            .update({"winning_outcome_id": winning_outcome_id, "resolved": True})
            .eq("pool_id", pool_id)
            .eq("id", bet_id)
            .eq("resolved", False)
            .select(_BET_COLUMNS)
            .execute()
            .data
        )
        return _to_bet(rows[0]) if rows else None

    def resolve_text_bet(self, pool_id: str, bet_id: str, judgements: dict[str, bool]) -> Bet:
        try:
            rows = self._db.rpc("resolve_text_bet", {
                "target_pool": pool_id, "target_bet": bet_id, "judgements": judgements,
            }).execute().data
        except APIError as error:
            if error.code == "PT400":
                raise ValidationError(error.message) from error
            if error.code == "PT409":
                raise ConflictError(error.message) from error
            raise
        if not rows:
            raise NotFoundError("Bet not found.")
        return _to_bet(rows[0])

    def create_bet(self, pool_id: str, new_bet: NewBet) -> Bet:
        bet_id = self._db.table("bets").insert({
            "pool_id": pool_id,
            "statement": new_bet.statement,
            "presentation": new_bet.presentation.value,
            "answer_type": new_bet.answer_type.value,
        }).execute().data[0]["id"]

        # Keep the existing cleanup approach until #31 introduces transactions.
        # Text Bets have no options, so there is nothing to insert.
        if new_bet.options:
            try:
                self._db.table("outcomes").insert(
                    [
                        {"bet_id": bet_id, "label": label, "position": position}
                        for position, label in enumerate(new_bet.options)
                    ]
                ).execute()
            except Exception:
                self._db.table("bets").delete().eq("id", bet_id).execute()
                raise

        row = (
            self._db.table("bets")
            .select(_BET_COLUMNS)
            .eq("id", bet_id)
            .single()
            .execute()
            .data
        )
        return _to_bet(row)


def _to_pool(row: dict) -> Pool:
    bets = sorted(
        (_to_bet(bet) for bet in row.get("bets") or []),
        key=lambda bet: (bet.created_at, bet.id),
    )
    return Pool(
        id=str(row["id"]),
        name=row["name"],
        description=row["description"],
        deadline=datetime.fromisoformat(row["deadline"]),
        creator=UserSummary(id=str(row["creator"]["id"]), name=row["creator"]["name"]),
        decider=UserSummary(id=str(row["decider"]["id"]), name=row["decider"]["name"]),
        created_at=datetime.fromisoformat(row["created_at"]),
        bets=tuple(bets),
    )


def _to_bet(row: dict) -> Bet:
    options = sorted(row.get("outcomes") or [], key=lambda outcome: outcome["position"])
    answer_type = AnswerType(row["answer_type"])
    return Bet(
        id=str(row["id"]),
        pool_id=str(row["pool_id"]),
        statement=row["statement"],
        options=tuple(Outcome(id=str(option["id"]), label=option["label"]) for option in options),
        created_at=datetime.fromisoformat(row["created_at"]),
        presentation=BetPresentation(row["presentation"]),
        answer_type=answer_type,
        resolution=_to_resolution(row, answer_type),
    )


def _to_resolution(row: dict, answer_type: AnswerType) -> Resolution | None:
    if not row["resolved"]:
        return None
    if answer_type == AnswerType.TEXT:
        return TextResolution()
    return ChoiceResolution(winning_outcome_id=str(row["winning_outcome_id"]))
