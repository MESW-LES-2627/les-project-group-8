"""Score use cases: load the Pools and their revealed Picks, then build a Leaderboard or a Record."""

from dataclasses import replace

from picks.service import PickService
from pools.models import Pool
from pools.service import PoolService
from pools.states import PicksNotRevealed
from shared.errors import ConflictError, ValidationError
from users.service import UserService

from .models import LeaderboardEntry, Score, UserRecord, count_scores, leaderboard


class ScoreService:
    def __init__(self, pools: PoolService, picks: PickService, users: UserService):
        self._pools = pools
        self._picks = picks
        self._users = users

    def get_leaderboard(self, pool_id: str, viewer_id: str | None = None) -> list[LeaderboardEntry]:
        pool = self._pools.read_pool(pool_id, viewer_id)
        try:
            scores = self._scores_in(pool)
        except PicksNotRevealed:
            return []  # AC 31.6: empty while the Pool is open
        return [
            replace(entry, former_member=pool.is_former_member(entry.score.user_id))
            for entry in leaderboard(scores.values())
        ]

    def get_record(self, user_id: str, pool_ids: list[str], viewer_id: str | None = None) -> UserRecord:
        """Aggregate one User's Record over the selected Pools, counting each Pool once.

        An unlisted Pool the viewer is not a Member of is unknown, even when the viewer is that User (US37).
        """
        scores_by_pool = self._scores_by_pool(pool_ids, viewer_id)
        return UserRecord.of(self._users.get_user(user_id), scores_by_pool)

    def _scores_by_pool(self, pool_ids: list[str], viewer_id: str | None) -> list[tuple[Pool, dict[str, Score]]]:
        """Each selected Pool's Scores, counting a repeated Pool once.

        Every Pool is loaded before any is counted, so an unknown Pool gets 404
        even when another selected Pool is still open.
        """
        if not pool_ids:
            raise ValidationError("Select at least one pool.")
        selected: dict[str, Pool] = {}
        for pool_id in pool_ids:
            pool = self._pools.read_pool(pool_id, viewer_id)
            selected.setdefault(pool.id, pool)
        scores_by_pool = []
        for pool in selected.values():
            try:
                scores_by_pool.append((pool, self._scores_in(pool)))
            except PicksNotRevealed:
                raise ConflictError(
                    f"Pool '{pool.name}' is still open; its Record is not available before its deadline."
                )
        return scores_by_pool

    def _scores_in(self, pool: Pool) -> dict[str, Score]:
        return count_scores(pool, self._picks.picks_after_deadline(pool))
