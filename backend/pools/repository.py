"""Database access for pools, with plain parameterized SQL over Psycopg (ADR 0012).

`get_connection` returns the request's connection; Flask commits or rolls back its transaction, so a
write spanning several rows (a Bet and its Outcomes) is saved whole or not at all."""

from collections import defaultdict
from collections.abc import Callable, Mapping
from datetime import datetime

from psycopg import Connection
from psycopg.errors import InvalidRegularExpression, QueryCanceled
from psycopg.types.json import Jsonb

from shared.db import execute

from .answers import AnswerType, answer_strategy_for
from .listing import PoolListItem, PoolSearch
from .locks import PoolLock
from .models import (
    UNSET,
    Bet,
    BetChanges,
    BetPresentation,
    ChoiceResolution,
    Membership,
    MembershipStatus,
    Memberships,
    NewBet,
    NewPool,
    Outcome,
    PickVisibility,
    Pool,
    PoolChanges,
    Resolution,
    TextResolution,
    UserSummary,
    oldest_first,
)

# Read from `b` (bets, or rows returned by a write); the Outcomes come as two arrays in position order.
_BET_COLUMNS = (
    "b.id, b.pool_id, b.statement, b.winning_outcome_id, b.created_at, b.presentation, b.answer_type,"
    " b.resolved, b.text_judgements,"
    " ARRAY(SELECT o.id FROM outcomes o WHERE o.bet_id = b.id ORDER BY o.position, o.id) AS outcome_ids,"
    " ARRAY(SELECT o.label FROM outcomes o WHERE o.bet_id = b.id ORDER BY o.position, o.id) AS outcome_labels"
)

# Read from `p` (pools) joined to `c` (its Creator's users row).
_POOL_COLUMNS = (
    "p.id, p.name, p.description, p.deadline, p.lock_at, p.pick_visibility, p.reveal_at,"
    " p.created_at, p.listed, c.id AS creator_id, c.name AS creator_name"
)

# Read from `m` (memberships, or rows returned by a write) joined to `u` (users).
_MEMBERSHIP_COLUMNS = "m.status, m.created_at, u.id AS user_id, u.name"

# The ids of the Pools one User (the single parameter) is a Member of.
_MEMBER_POOL_IDS = "SELECT pool_id FROM memberships WHERE user_id = %s AND status = 'member'"

# The weakest clause that covers each kind of write. A request that only reads waits for none of them.
_LOCK_CLAUSES = {
    PoolLock.SHARED: "FOR SHARE",
    PoolLock.EXCLUSIVE: "FOR NO KEY UPDATE",
    PoolLock.DELETE: "FOR UPDATE",
}

# Bounds a user-supplied name search: Flask connects as an owner role with no timeout of its own (US40).
_SEARCH_STATEMENT_TIMEOUT = "8s"


class PostgresPoolRepository:
    def __init__(self, get_connection: Callable[[], Connection]):
        self._get_connection = get_connection

    def list_pools(
        self,
        mine_of: str | None = None,
        viewer_id: str | None = None,
        search: PoolSearch | None = None,
        creator_id: str | None = None,
        member_id: str | None = None,
    ) -> list[PoolListItem] | None:
        """Newest first: Explore's listed Pools, or with `mine_of` the Pools that User is a Member of.

        Each Pool's Decider is left as its Creator, and its memberships hold only the viewer's row.
        A `search` narrows by name in the database, under a statement timeout that guards slow patterns (US40).
        A `creator_id` narrows to the Pools that User created (US41).
        A `member_id` narrows to the Pools that User is a Member of; it never widens the scope, so an
        unlisted Pool still needs `mine_of` to be a Member of it (US42).
        Returns None when Postgres refuses the search pattern or the search outlives its timeout.
        """
        if mine_of is None:
            chosen, params = "p.listed", ()
        else:
            chosen, params = f"p.id IN ({_MEMBER_POOL_IDS})", (mine_of,)
        if member_id is not None:
            chosen += f" AND p.id IN ({_MEMBER_POOL_IDS})"
            params = (*params, member_id)
        search_condition, search_params = ("", ())
        if search is not None:
            # Both modes are POSIX regexes; literal mode escapes every metacharacter first (US40).
            pattern = search.text if search.regex else _literal_pattern(search.text)
            search_condition = " AND p.name ~* %s"
            search_params = (pattern,)
            # SET LOCAL lasts only until the request's transaction ends, so the pooled connection is left as it was.
            execute(self._get_connection(), f"SET LOCAL statement_timeout = '{_SEARCH_STATEMENT_TIMEOUT}'")
        creator_condition, creator_params = ("", ())
        if creator_id is not None:
            creator_condition = " AND p.creator_id = %s"
            creator_params = (creator_id,)
        try:
            rows = execute(
                self._get_connection(),
                f"SELECT {_POOL_COLUMNS}, count(b.id) AS bet_count,"
                " count(b.id) FILTER (WHERE NOT b.resolved) AS unresolved_bet_count,"
                " v.status AS viewer_status, v.created_at AS viewer_since"
                " FROM pools p JOIN users c ON c.id = p.creator_id"
                " LEFT JOIN bets b ON b.pool_id = p.id"
                " LEFT JOIN memberships v ON v.pool_id = p.id AND v.user_id = %s"
                f" WHERE {chosen}{search_condition}{creator_condition}"
                " GROUP BY p.id, c.id, v.pool_id, v.user_id ORDER BY p.created_at DESC, p.id",
                (viewer_id, *params, *search_params, *creator_params),
            ).fetchall()
        except InvalidRegularExpression:
            # Postgres alone judges a regex (POSIX ARE); the service answers its refusal with 400.
            if search is not None and search.regex:
                return None
            raise
        except QueryCanceled:
            # Only a search sets the timeout; the service answers it with 400, like a refused pattern (US40).
            if search is not None:
                return None
            raise
        return [_to_list_item(row, viewer_id) for row in rows]

    def get_pool(self, pool_id: str, lock: PoolLock | None = None) -> Pool | None:
        """The Pool, locked first if the request is going to write."""
        if lock is not None and not self._lock_pool("id = %s", (pool_id,), lock):
            return None
        pools = self._pools("p.id = %s", (pool_id,))
        return pools[0] if pools else None

    def get_pick_counts(self, pool_id: str, creator_id: str) -> dict[str, int]:
        """Return aggregate Pick counts for the Creator's Pool."""
        rows = execute(
            self._get_connection(),
            "SELECT b.id, count(pk.id) AS picks FROM pools p JOIN bets b ON b.pool_id = p.id"
            " LEFT JOIN picks pk ON pk.bet_id = b.id WHERE p.id = %s AND p.creator_id = %s GROUP BY b.id",
            (pool_id, creator_id),
        ).fetchall()
        return {str(row["id"]): row["picks"] for row in rows}

    def get_pool_for_bet(self, bet_id: str, lock: PoolLock) -> Pool | None:
        """Lock the owning Pool and return it with only the requested Bet loaded."""
        if not self._lock_pool("id = (SELECT pool_id FROM bets WHERE id = %s)", (bet_id,), lock):
            return None
        pools = self._pools("p.id = (SELECT pool_id FROM bets WHERE id = %s)", (bet_id,), only_bet_id=bet_id)
        return pools[0] if pools else None

    def get_pools(self, pool_ids: set[str]) -> list[Pool]:
        """The Pools with these ids, in one read and in no set order; unknown ids are left out."""
        if not pool_ids:
            return []
        return self._pools("p.id = ANY(%s::uuid[])", (list(pool_ids),))

    def _lock_pool(self, condition: str, params: tuple, lock: PoolLock) -> bool:
        """Whether a Pool was locked. A separate read sees changes committed while the lock was awaited."""
        row = execute(
            self._get_connection(), f"SELECT 1 FROM pools WHERE {condition} {_LOCK_CLAUSES[lock]}", params
        ).fetchone()
        return row is not None

    def _pools(self, condition: str, params: tuple, only_bet_id: str | None = None) -> list[Pool]:
        """The Pools matching `condition`, each with its Members and its Bets (only `only_bet_id`, if given)."""
        rows = execute(
            self._get_connection(),
            f"SELECT {_POOL_COLUMNS}, d.id AS decider_id, d.name AS decider_name FROM pools p"
            " JOIN users c ON c.id = p.creator_id JOIN users d ON d.id = p.decider_id"
            f" WHERE {condition}",
            params,
        ).fetchall()
        if not rows:
            return []
        pool_ids = [row["id"] for row in rows]
        bets = defaultdict(list)
        for bet in execute(
            self._get_connection(),
            f"SELECT {_BET_COLUMNS} FROM bets b WHERE b.pool_id = ANY(%s::uuid[])"
            " AND (%s::uuid IS NULL OR b.id = %s::uuid) ORDER BY b.created_at, b.id",
            (pool_ids, only_bet_id, only_bet_id),
        ):
            bets[bet["pool_id"]].append(_to_bet(bet))
        memberships = defaultdict(list)
        for member in execute(
            self._get_connection(),
            f"SELECT m.pool_id, {_MEMBERSHIP_COLUMNS} FROM memberships m JOIN users u ON u.id = m.user_id"
            " WHERE m.pool_id = ANY(%s::uuid[]) ORDER BY m.created_at, m.user_id",
            (pool_ids,),
        ):
            memberships[member["pool_id"]].append(_to_membership(member))
        return [
            _to_pool(
                row,
                decider=UserSummary(str(row["decider_id"]), row["decider_name"]),
                bets=tuple(bets[row["id"]]),
                memberships=tuple(memberships[row["id"]]),
            )
            for row in rows
        ]

    def create_pool(self, new_pool: NewPool) -> Pool:
        pool_id = execute(
            self._get_connection(),
            "INSERT INTO pools"
            " (name, description, deadline, creator_id, decider_id, listed, lock_at, pick_visibility, reveal_at)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
            (
                new_pool.name,
                new_pool.description,
                new_pool.deadline,
                new_pool.creator.id,
                new_pool.decider.id,
                new_pool.listed,
                new_pool.lock_at,
                new_pool.pick_visibility.value,
                new_pool.reveal_at,
            ),
        ).fetchone()["id"]
        return self.get_pool(pool_id)

    def update_pool(self, pool_id: str, changes: PoolChanges) -> Pool | None:
        """Save the fields `changes` sets and return the Pool."""
        values = {
            column: value
            for column, value in (
                ("name", changes.name),
                ("description", changes.description),
                ("listed", changes.listed),
                ("deadline", changes.deadline),
            )
            if value is not None
        }
        if changes.lock_at is not UNSET:
            values["lock_at"] = changes.lock_at
        if changes.pick_visibility is not None:
            values["pick_visibility"] = changes.pick_visibility.value
        if changes.reveal_at is not UNSET:
            values["reveal_at"] = changes.reveal_at
        if values:
            assignments = ", ".join(f"{column} = %s" for column in values)
            execute(
                self._get_connection(), f"UPDATE pools SET {assignments} WHERE id = %s", (*values.values(), pool_id)
            )
        return self.get_pool(pool_id)

    def delete_pool(self, pool_id: str) -> None:
        """Delete the Pool. The database cascades to its Bets, Outcomes, Picks and Memberships (US52)."""
        execute(self._get_connection(), "DELETE FROM pools WHERE id = %s", (pool_id,))

    def add_join_request(self, pool_id: str, request: Membership) -> Membership:
        """Saves a pending request."""
        return self._membership_write(
            "INSERT INTO memberships (pool_id, user_id, status) VALUES (%s, %s, 'requested')",
            (pool_id, request.user.id),
        )[0]

    def approve_join_request(self, pool_id: str, user_id: str) -> Membership:
        """Turns a pending request into a membership."""
        return self._membership_write(
            "UPDATE memberships SET status = 'member' WHERE pool_id = %s AND user_id = %s", (pool_id, user_id)
        )[0]

    def approve_all_join_requests(self, pool_id: str) -> list[Membership]:
        """Turns every pending request into a membership, oldest first."""
        return oldest_first(self._membership_write(
            "UPDATE memberships SET status = 'member' WHERE pool_id = %s AND status = 'requested'", (pool_id,)
        ))

    def _membership_write(self, write: str, params: tuple) -> list[Membership]:
        """Runs `write` on memberships and returns every row it wrote, with its User's name."""
        rows = execute(
            self._get_connection(),
            f"WITH m AS ({write} RETURNING *) SELECT {_MEMBERSHIP_COLUMNS} FROM m JOIN users u ON u.id = m.user_id",
            params,
        ).fetchall()
        return [_to_membership(row) for row in rows]

    def delete_membership(self, pool_id: str, user_id: str) -> None:
        """Deletes a pending request or a membership."""
        execute(
            self._get_connection(), "DELETE FROM memberships WHERE pool_id = %s AND user_id = %s", (pool_id, user_id)
        )

    def delete_bet(self, bet_id: str) -> None:
        """Delete the Bet. The database cascades to its Outcomes and Picks."""
        execute(self._get_connection(), "DELETE FROM bets WHERE id = %s", (bet_id,))

    def resolve_bet(self, bet_id: str, winning_outcome_id: str) -> Bet:
        return self._write_resolution(bet_id, "winning_outcome_id", winning_outcome_id)

    def resolve_text_bet(self, bet_id: str, judgements: Mapping[str, bool]) -> Bet:
        return self._write_resolution(bet_id, "text_judgements", Jsonb(dict(judgements)))

    def _write_resolution(self, bet_id: str, column: str, value: object) -> Bet:
        return self._bet_write(f"UPDATE bets SET {column} = %s WHERE id = %s", (value, bet_id))

    def create_bet(self, pool_id: str, new_bet: NewBet) -> Bet:
        """Saves the Bet and its Outcomes in the request's transaction: both or, if one fails, neither."""
        bet_id = execute(
            self._get_connection(),
            "INSERT INTO bets (pool_id, statement, presentation, answer_type) VALUES (%s, %s, %s, %s) RETURNING id",
            (pool_id, new_bet.statement, new_bet.presentation.value, new_bet.answer_type.value),
        ).fetchone()["id"]
        self._insert_outcomes(bet_id, new_bet.options)
        row = execute(
            self._get_connection(), f"SELECT {_BET_COLUMNS} FROM bets b WHERE b.id = %s", (bet_id,)
        ).fetchone()
        return _to_bet(row)

    def update_bet(self, bet_id: str, changes: BetChanges) -> Bet:
        """Save the fields `changes` sets and return the Bet (US50).

        New Outcomes replace the old ones. The Bet has no Picks then, so deleting them cascades to none.
        """
        if changes.options is not None:
            execute(self._get_connection(), "DELETE FROM outcomes WHERE bet_id = %s", (bet_id,))
            self._insert_outcomes(bet_id, changes.options)
        return self._bet_write(
            "UPDATE bets SET statement = coalesce(%s, statement),"
            " answer_type = coalesce(%s, answer_type), presentation = coalesce(%s, presentation) WHERE id = %s",
            (
                changes.statement,
                changes.answer_type.value if changes.answer_type is not None else None,
                changes.presentation.value if changes.presentation is not None else None,
                bet_id,
            ),
        )

    def _insert_outcomes(self, bet_id: str, options: tuple[str, ...]) -> None:
        """Text Bets have no options, so this inserts nothing for them."""
        execute(
            self._get_connection(),
            "INSERT INTO outcomes (bet_id, label, position)"
            " SELECT %s, label, ord - 1 FROM unnest(%s::text[]) WITH ORDINALITY AS o(label, ord)",
            (bet_id, list(options)),
        )

    def _bet_write(self, write: str, params: tuple) -> Bet:
        """Runs `write` on one Bet and returns it as saved."""
        row = execute(
            self._get_connection(), f"WITH b AS ({write} RETURNING *) SELECT {_BET_COLUMNS} FROM b", params
        ).fetchone()
        return _to_bet(row)


def _literal_pattern(text: str) -> str:
    """A POSIX regex matching `text` exactly, for case-insensitive "contains" without regex mode (US40)."""
    metacharacters = set("\\.^$|?*+()[]{}")
    return "".join(f"\\{char}" if char in metacharacters else char for char in text)


def _to_pool(
    row: dict,
    decider: UserSummary | None = None,
    bets: tuple[Bet, ...] = (),
    memberships: tuple[Membership, ...] = (),
) -> Pool:
    """Without `decider`, the Pool's Decider is left as its Creator."""
    creator = UserSummary(str(row["creator_id"]), row["creator_name"])
    return Pool(
        id=str(row["id"]),
        name=row["name"],
        description=row["description"],
        deadline=row["deadline"],
        decider=decider or creator,
        created_at=row["created_at"],
        bets=bets,
        listed=row["listed"],
        memberships=Memberships(creator, memberships),
        lock_at=row["lock_at"],
        pick_visibility=PickVisibility(row["pick_visibility"]),
        reveal_at=row["reveal_at"],
    )


def _to_list_item(row: dict, viewer_id: str | None) -> PoolListItem:
    # The list never shows names of Members, so the viewer's own row carries none.
    memberships = (
        (Membership(UserSummary(viewer_id, ""), MembershipStatus(row["viewer_status"]), row["viewer_since"]),)
        if row["viewer_status"] is not None
        else ()
    )
    # PoolSummary omits decider, so the list query skips joining it.
    pool = _to_pool(row, memberships=memberships)
    return PoolListItem(pool=pool, bet_count=row["bet_count"], unresolved_bet_count=row["unresolved_bet_count"])


def _to_membership(row: dict) -> Membership:
    return Membership(
        user=UserSummary(str(row["user_id"]), row["name"]),
        status=MembershipStatus(row["status"]),
        created_at=row["created_at"],
    )


def _to_bet(row: dict) -> Bet:
    answer_type = AnswerType(row["answer_type"])
    return Bet(
        id=str(row["id"]),
        pool_id=str(row["pool_id"]),
        statement=row["statement"],
        options=tuple(
            Outcome(id=str(outcome_id), label=label)
            for outcome_id, label in zip(row["outcome_ids"], row["outcome_labels"])
        ),
        created_at=row["created_at"],
        presentation=BetPresentation(row["presentation"]),
        answer_strategy=answer_strategy_for(answer_type),
        resolution=_to_resolution(row["resolved"], answer_type, row["winning_outcome_id"], row["text_judgements"]),
    )


def _to_resolution(resolved: bool, answer_type: AnswerType, winning_outcome_id, text_judgements) -> Resolution | None:
    if not resolved:
        return None
    if answer_type == AnswerType.TEXT:
        return TextResolution(judgements=text_judgements)
    return ChoiceResolution(winning_outcome_id=str(winning_outcome_id))
