"""Business rules for picks."""

from dataclasses import replace

from pools.models import Pool, TextResolution
from pools.service import PoolService
from pools.states import PicksNotRevealed
from shared.errors import NotFoundError, ValidationError
from shared.validation import accept_only, require_json_object
from users.models import User

from .models import Pick


class PickService:
    def __init__(self, repository, pools: PoolService):
        self._repository = repository
        self._pools = pools

    def list_picks(self, pool_id, user: User) -> list[Pick]:
        """Every User's Picks after the deadline; before it, only `user`'s own. Members only if unlisted."""
        pool = self._pools.read_pool(pool_id, user.id)
        try:
            return self.picks_after_deadline(pool)
        except PicksNotRevealed:
            if not pool.bets:
                return []
            return self._repository.list_user_picks(tuple(bet.id for bet in pool.bets), user.id)

    def picks_after_deadline(self, pool: Pool) -> list[Pick]:
        """Every User's Picks in `pool`. Raises PicksNotRevealed before its deadline."""
        return pool.reveal(lambda: self._all_picks(pool))

    def _all_picks(self, pool: Pool) -> list[Pick]:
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

    def pick_ids_to_judge(self, bet_id: str) -> set[str]:
        """The ids of the text Picks on `bet_id`, which its Resolution must judge."""
        pick_ids, total = self._repository.text_pick_ids_for_resolution(bet_id)
        # A capped PostgREST response must not make a partial judgement look complete.
        if total != len(pick_ids):
            raise ValidationError("Classify every answer to this bet.")
        return pick_ids

    def save_pick(self, pool_id, bet_id, payload, user: User) -> Pick:
        # The participant is the logged-in User, so a `user_id` is refused too.
        payload = require_json_object(payload)
        accept_only(payload, "outcome_id", "answer_text")

        try:
            pool = self._pools.get_pool(pool_id)
        except NotFoundError:
            raise ValidationError("Field 'pool_id' must be the id of an existing pool.")

        bet_id = str(bet_id)
        # Raises before anything is written, so an invalid answer keeps the saved Pick.
        answer = pool.answer(bet_id, payload, by=user)
        return self._repository.create_or_replace(bet_id, user.id, answer)
