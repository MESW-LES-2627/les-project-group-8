"""Count resolved picks, rank a Pool, and aggregate a User's Record across Pools."""

from picks.service import PickService
from pools.answers import ChoiceAnswer
from pools.models import ChoiceResolution, Pool, TextResolution
from pools.service import PoolService
from pools.states import PicksNotRevealed
from shared.errors import ConflictError, ValidationError
from users.service import UserService

from .models import LeaderboardEntry, RecordPool, UserRecord


class ScoreService:
    def __init__(self, pools: PoolService, picks: PickService, users: UserService):
        self._pools = pools
        self._picks = picks
        self._users = users

    def get_leaderboard(self, pool_id: str) -> list[LeaderboardEntry]:
        pool = self._pools.get_pool(pool_id)
        try:
            records = self._records_in(pool)
        except PicksNotRevealed:
            return []  # AC 31.6: empty while the Pool is open
        entries = sorted(records.values(), key=lambda entry: (-entry.wins, entry.losses, entry.user_id))
        previous_score = None
        rank = 0
        for position, entry in enumerate(entries, start=1):
            score = (entry.wins, entry.losses)
            if score != previous_score:
                rank = position
            entry.rank = rank
            previous_score = score
        return entries

    def get_record(self, user_id: str, pool_ids: list[str]) -> UserRecord:
        """Aggregate one User's Record over the selected Pools, counting each Pool once."""
        records_by_pool = self._records_by_pool(pool_ids)
        user = self._users.get_user(user_id)
        record = UserRecord(
            user_id=user.id,
            user_name=user.name,
            pools=tuple(RecordPool(id=pool.id, name=pool.name) for pool, _ in records_by_pool),
        )
        for _, records in records_by_pool:
            entry = records.get(user.id)
            if entry is not None:
                record.wins += entry.wins
                record.losses += entry.losses
        return record

    def _records_by_pool(self, pool_ids: list[str]) -> list[tuple[Pool, dict[str, LeaderboardEntry]]]:
        """Each selected Pool's Records, counting a repeated Pool once.

        Every Pool is loaded before any is counted, so an unknown Pool gets 404
        even when another selected Pool is still open.
        """
        if not pool_ids:
            raise ValidationError("Select at least one pool.")
        selected: dict[str, Pool] = {}
        for pool_id in pool_ids:
            pool = self._pools.get_pool(pool_id)
            selected.setdefault(pool.id, pool)
        records_by_pool = []
        for pool in selected.values():
            try:
                records_by_pool.append((pool, self._records_in(pool)))
            except PicksNotRevealed:
                raise ConflictError(
                    f"Pool '{pool.name}' is still open; its Record is not available before its deadline."
                )
        return records_by_pool

    def _records_in(self, pool: Pool) -> dict[str, LeaderboardEntry]:
        resolutions = {bet.id: bet.resolution for bet in pool.bets}
        records: dict[str, LeaderboardEntry] = {}
        for pick in self._picks.picks_after_deadline(pool):
            if pick.user_id not in records:
                records[pick.user_id] = LeaderboardEntry(pick.user_id, pick.user.name)
            record = records[pick.user_id]
            resolution = resolutions[pick.bet_id]
            if isinstance(resolution, ChoiceResolution):
                correct: bool | None = pick.answer == ChoiceAnswer(resolution.winning_outcome_id)
            elif isinstance(resolution, TextResolution):
                correct = pick.is_correct
            else:
                correct = None
            if correct is True:
                record.wins += 1
            elif correct is False:
                record.losses += 1
        return records
