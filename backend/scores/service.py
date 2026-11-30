"""Count resolved picks, rank a Pool, and aggregate a User's Record across Pools."""

from picks.models import ChoiceAnswer
from picks.service import PickService
from pools.models import Pool, PoolStatus
from pools.service import PoolService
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
        if pool.status() == PoolStatus.OPEN:
            # Nobody sees who has picked before the deadline.
            return []
        records = self._records_in(pool)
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
        pools = self._selected_pools(pool_ids)
        user = self._users.get_user(user_id)
        record = UserRecord(
            user_id=user.id,
            user_name=user.name,
            pools=tuple(RecordPool(id=pool.id, name=pool.name) for pool in pools),
        )
        for pool in pools:
            entry = self._records_in(pool).get(user.id)
            if entry is not None:
                record.wins += entry.wins
                record.losses += entry.losses
        return record

    def _selected_pools(self, pool_ids: list[str]) -> list[Pool]:
        if not pool_ids:
            raise ValidationError("Select at least one pool.")
        selected: dict[str, Pool] = {}
        for pool_id in pool_ids:
            pool = self._pools.get_pool(pool_id)
            selected.setdefault(pool.id, pool)
        for pool in selected.values():
            if pool.status() == PoolStatus.OPEN:
                raise ConflictError(
                    f"Pool '{pool.name}' is still open; its Record is not available before its deadline."
                )
        return list(selected.values())

    def _records_in(self, pool: Pool) -> dict[str, LeaderboardEntry]:
        winners = {bet.id: bet.winning_outcome_id for bet in pool.bets}
        records: dict[str, LeaderboardEntry] = {}
        for pick in self._picks.list_all_picks(pool):
            if pick.user_id not in records:
                records[pick.user_id] = LeaderboardEntry(pick.user_id, pick.user.name)
            record = records[pick.user_id]
            winning_outcome_id = winners[pick.bet_id]
            # Only choice Bets are resolved for now, so text Picks count neither way.
            if winning_outcome_id is not None:
                if pick.answer == ChoiceAnswer(winning_outcome_id):
                    record.wins += 1
                else:
                    record.losses += 1
        return records
