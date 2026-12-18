import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import board_history
from board_history import fetch_board, history_rows, main, time_t

BOARD = 27
REPO = "MESW-LES-2627/les-project-group-8"


def status(at, previous, new, project=BOARD):
    return {"__typename": "ProjectV2ItemStatusChangedEvent", "createdAt": at, "previousStatus": previous,
            "status": new, "project": {"number": project}}


def assigned(at, login):
    return {"__typename": "AssignedEvent", "createdAt": at, "assignee": {"login": login}}


def closed(at, reason):
    return {"__typename": "ClosedEvent", "createdAt": at, "stateReason": reason}


def item(number, joined, events, labels=(), kind=None, estimate=None, prs=()):
    """A board item as the `items` query in scripts/board_history.py returns it."""
    return {"createdAt": joined, "estimate": {"number": estimate} if estimate is not None else None, "content": {
        "number": number, "title": f"Issue {number}", "url": f"https://github.com/{REPO}/issues/{number}",
        "createdAt": "2026-12-01T00:00:00Z", "closedAt": None,
        "issueType": {"name": kind} if kind else None, "labels": {"nodes": [{"name": n} for n in labels]},
        "closedByPullRequestsReferences": {"nodes": [{"number": p, "url": f"https://github.com/{REPO}/pull/{p}"}
                                                     for p in prs]},
        "timelineItems": {"totalCount": len(events), "nodes": events}}}


# Iteration 4 in miniature: US35 is the first story out of To do, at 13:38:16; a Task left To do earlier,
# which does not move T; US36, closed as not planned and so moved to Done, was dropped, not started, and does not move T
# either until it is reopened; a story joined that afternoon; another board's event and a later restaging are ignored.
ITEMS = [
    item(343, "2026-12-05T12:15:53Z", [
        status("2026-12-05T12:15:55Z", "", "To do"),
        status("2026-12-05T13:00:00Z", "Backlog", "In progress", project=8),
        status("2026-12-05T13:38:16Z", "To do", "In progress"),
        status("2026-12-05T17:30:44Z", "In progress", "Done"),
        assigned("2026-12-07T16:41:05Z", "Joaolfc0"),
        status("2026-12-18T12:40:59Z", "Done", "To do"),
        status("2026-12-18T12:49:12Z", "To do", "Done"),
    ], labels=["user-story"], kind="Feature", estimate=8.0, prs=[400]),
    item(344, "2026-12-05T12:15:53Z", [
        status("2026-12-05T12:15:56Z", "", "To do"),
        closed("2026-12-05T13:34:22Z", "NOT_PLANNED"),
        status("2026-12-05T13:34:24Z", "To do", "Done"),
    ], labels=["user-story"]),
    item(410, "2026-12-05T14:42:00Z", [status("2026-12-05T14:42:02Z", "", "To do")], labels=["user-story"]),
    item(600, "2026-12-04T10:00:00Z", [
        status("2026-12-04T10:00:01Z", "", "To do"),
        status("2026-12-05T09:00:00Z", "To do", "In progress"),
        assigned("2026-12-05T08:59:00Z", "alef"),
    ], kind="Task", estimate=2.0),
    item(300, "2026-12-04T10:00:00Z", [], labels=["epic", "user-story"]),
    {"createdAt": "2026-12-05T12:00:00Z", "estimate": None, "content": {}},  # a draft item or a pull request
]


class TimeTTest(unittest.TestCase):
    def test_is_one_second_before_the_first_story_left_to_do_on_this_board(self):
        self.assertEqual(time_t(ITEMS, BOARD), "2026-12-05T13:38:15Z")

    def test_is_none_while_every_story_is_still_to_do(self):
        self.assertIsNone(time_t(ITEMS[2:3], BOARD))

    def test_a_story_closed_as_not_planned_does_not_count_until_it_is_reopened(self):
        self.assertIsNone(time_t(ITEMS[1:3], BOARD))
        reopened = json.loads(json.dumps(ITEMS[1]))
        reopened["content"]["timelineItems"]["nodes"].insert(
            2, {"__typename": "ReopenedEvent", "createdAt": "2026-12-05T13:34:23Z"})
        self.assertEqual(time_t([reopened], BOARD), "2026-12-05T13:34:23Z")


class HistoryRowsTest(unittest.TestCase):
    def rows(self, t="2026-12-05T13:38:15Z"):
        return history_rows(ITEMS, BOARD, t)

    def test_one_table_for_the_stories_and_one_for_the_tasks_and_bugs(self):
        stories, technical = self.rows()
        self.assertEqual([r["issue"] for r in stories], [343, 344, 410])
        self.assertEqual([r["issue"] for r in technical], [600])

    def test_replays_the_timeline_of_this_board(self):
        row = self.rows()[0][0]
        self.assertEqual(row, {
            "issue": 343, "title": "Issue 343", "url": f"https://github.com/{REPO}/issues/343",
            "joined": "2026-12-05T12:15:53Z", "first_in_progress": "2026-12-05T13:38:16Z",
            "first_done": "2026-12-05T17:30:44Z",
            "first_assigned": {"at": "2026-12-07T16:41:05Z", "login": "Joaolfc0"},
            "prs": [{"number": 400, "url": f"https://github.com/{REPO}/pull/400"}], "estimate": 8,
            "opened": "2026-12-01T00:00:00Z", "closed": None, "status_at_t": "To do",
        })

    def test_status_at_t_is_the_last_status_set_by_then(self):
        stories, technical = self.rows()
        self.assertEqual([r["status_at_t"] for r in stories + technical], ["To do", "Done", None, "In progress"])
        self.assertEqual(self.rows("2026-12-06T00:00:00Z")[0][0]["status_at_t"], "Done")

    def test_without_t_no_status_at_t(self):
        self.assertEqual({r["status_at_t"] for r in self.rows(None)[0]}, {None})


class MainTest(unittest.TestCase):
    def test_prints_t_and_writes_both_tables(self):
        with tempfile.TemporaryDirectory() as out, contextlib.redirect_stdout(io.StringIO()) as stdout:
            main([out, "--repo", REPO, "--iteration", "4"],
                 fetch_board=lambda owner, iteration: ({"title": "Group 8 — Iteration 4", "number": BOARD}, ITEMS))
            md = (Path(out) / "board-history.md").read_text()
            data = json.loads((Path(out) / "board-history.json").read_text())
        self.assertIn("T = 2026-12-05T13:38:15Z", stdout.getvalue())
        self.assertIn("### Iteration 4 board", md)
        self.assertIn("### Technical work", md)
        self.assertIn("1 story joined later that day, after work had begun", md)
        self.assertIn("current values", md)
        self.assertEqual((data["t"], len(data["stories"]), len(data["technical_work"])), ("2026-12-05T13:38:15Z", 3, 1))

    def test_a_failed_board_read_warns_and_writes_nothing(self):
        def fail(owner, iteration):
            raise KeyError("data")
        with tempfile.TemporaryDirectory() as out, contextlib.redirect_stderr(io.StringIO()) as stderr:
            self.assertEqual(main([out, "--repo", REPO], fetch_board=fail), 0)
            self.assertEqual(list(Path(out).iterdir()), [])
        self.assertIn("::warning::", stderr.getvalue())


class FetchBoard(unittest.TestCase):
    def test_reads_each_issue_timeline_by_id_in_batches(self):
        items = [{"content": {"id": f"I{n}"}} for n in range(3)] + [{"content": None}]
        queries = []

        def gql(query):
            queries.append(query)
            ids = json.loads(query[query.index("["):query.index("]") + 1])
            return {"nodes": [{"timelineItems": {"totalCount": 0, "nodes": [i]}} for i in ids]}
        with mock.patch.multiple(board_history, BATCH=2, gql=gql, current_board=lambda owner, iteration: {"number": BOARD},
                                 board_items=lambda owner, number, content: iter(items)):
            board, got = fetch_board("o")
        self.assertEqual(len(queries), 2)
        self.assertEqual([i["content"]["timelineItems"]["nodes"] for i in got[:3]], [["I0"], ["I1"], ["I2"]])


if __name__ == "__main__":
    unittest.main()
