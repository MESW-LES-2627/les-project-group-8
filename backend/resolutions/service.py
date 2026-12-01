"""Publish a Resolution after checking the Pool, Bet and submitted Picks."""

from picks.service import PickService
from pools.models import AnswerType, Bet, ChoiceResolution, TextResolution
from pools.service import PoolService
from shared.errors import ValidationError
from shared.validation import require_json_object
from users.models import User


class ResolutionService:
    def __init__(self, pools: PoolService, picks: PickService):
        self._pools = pools
        self._picks = picks

    def resolve_bet(self, pool_id: str, bet_id: str, payload, user: User) -> Bet:
        bet = self._pools.require_resolvable_bet(pool_id, bet_id, user)
        payload = require_json_object(payload)
        if bet.answer_type == AnswerType.TEXT:
            if "winning_outcome_id" in payload:
                raise ValidationError("Field 'winning_outcome_id' is not accepted for a text bet.")
            judgements = payload.get("judgements")
            if not isinstance(judgements, dict) or not all(isinstance(value, bool) for value in judgements.values()):
                raise ValidationError("Field 'judgements' must map Pick IDs to booleans.")
            self._picks.validate_judgements(bet.id, judgements)
            return self._pools.publish_resolution(bet, TextResolution(judgements))

        if "judgements" in payload:
            raise ValidationError("Field 'judgements' is not accepted for a multiple-choice bet.")
        outcome_id = payload.get("winning_outcome_id")
        if not isinstance(outcome_id, str) or not any(option.id == outcome_id for option in bet.options):
            raise ValidationError("Field 'winning_outcome_id' must be one of the bet's options.")
        return self._pools.publish_resolution(bet, ChoiceResolution(outcome_id))
