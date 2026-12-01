"""Business rules for picks."""

from dataclasses import replace
from typing import Mapping

from pools.models import AnswerType, Pool, TextResolution
from pools.service import PoolService
from shared.errors import NotFoundError, ValidationError
from shared.validation import require_json_object
from users.models import User

from .answers import AnswerValidationStrategy
from .models import Pick


class PickService:
    def __init__(
        self,
        repository,
        pools: PoolService,
        validators: Mapping[AnswerType, AnswerValidationStrategy],
    ):
        missing = set(AnswerType) - set(validators)
        if missing:
            # Fail at startup rather than on the first Pick for that answer type.
            raise ValueError(f"No answer validator for {sorted(t.value for t in missing)}.")
        self._repository = repository
        self._pools = pools
        # One strategy per answer type; see picks/answers.py.
        self._validators = validators

    def list_picks(self, pool_id, user: User) -> list[Pick]:
        pool = self._pools.get_pool(pool_id)
        if not pool.bets:
            return []
        bet_ids = tuple(bet.id for bet in pool.bets)
        if pool.state().picks_are_public:
            return self.list_all_picks(pool)
        return self._repository.list_user_picks(bet_ids, user.id)

    def list_all_picks(self, pool: Pool) -> list[Pick]:
        # Ignores the deadline, so no route may return it while the Pool is open (US16).
        if not pool.bets:
            return []
        picks = self._repository.list_all_picks(tuple(bet.id for bet in pool.bets))
        judgements = {
            bet.id: bet.resolution.judgements
            for bet in pool.bets
            if isinstance(bet.resolution, TextResolution)
        }
        return [
            replace(pick, is_correct=judgements[pick.bet_id].get(pick.id))
            if pick.bet_id in judgements else pick
            for pick in picks
        ]

    def validate_judgements(self, bet_id: str, judgements: dict[str, bool]) -> None:
        pick_ids, total = self._repository.text_pick_ids_for_resolution(bet_id)
        # A capped PostgREST response must not make a partial judgement look complete.
        if total != len(pick_ids) or judgements.keys() != pick_ids:
            raise ValidationError("Classify every answer to this bet.")

    def save_pick(self, pool_id, bet_id, payload, user: User) -> Pick:
        payload = require_json_object(payload)

        if "user_id" in payload:
            # The participant is the logged-in User; refuse an id so impersonation is obvious.
            raise ValidationError(
                "Field 'user_id' is not accepted: the participant is the logged-in user."
            )

        try:
            pool = self._pools.get_pool(pool_id)
        except NotFoundError:
            raise ValidationError("Field 'pool_id' must be the id of an existing pool.")

        bet = pool.find_bet(str(bet_id))
        if bet is None:
            raise ValidationError("Field 'bet_id' must be the id of a bet in this pool.")

        pool.state().require_pick()
        bet.state.require_pick()

        validator = self._validators[bet.answer_type]
        # Raises before anything is written, so an invalid answer keeps the saved Pick.
        answer = validator.validate(payload, bet)

        return self._repository.create_or_replace(bet.id, user.id, answer)
