#!/usr/bin/env python3
"""Rebuild the iteration board's history from GitHub's recorded timeline events (#719).

    python3 scripts/board_history.py OUT_DIR --repo OWNER/REPO [--iteration N]

Reads the board "Group 8 — Iteration N" (--iteration), or the open one with the highest number, and replays each
item's timeline: its project status changes on this board, its assignments, and when it was opened, closed and
reopened. Writes OUT_DIR/board-history.md and OUT_DIR/board-history.json with one table per view, the Iteration N
board (label user-story, never an epic) and Technical work (issue type Task or Bug). A row holds when the item joined
the board, its first In progress, its first Done, its first assignment and to whom, its linked PRs, its current
Estimate and its status at T. T is one second before the first story left To do, not counting a story closed as not
planned or a duplicate; the script computes and prints it, so nobody picks the moment shown. The timeline does not
record Estimate changes, so estimates are current values.
A failed board read, or no such board, warns and writes nothing: the other views still publish.
Needs a token with the project scope in GH_TOKEN (PROJECT_TOKEN in CI). Self-check: scripts/test_board_history.py.
"""
import argparse
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path

from board import READ_ERRORS, board_items, current_board, gql, warn
from iteration_backlog import cell, labels

# shortcut: replays only the first EVENTS timeline events per issue and warns past it; paginate timelineItems if one does.
EVENTS = 100
TIMELINE = (
    f"timelineItems(first:{EVENTS},itemTypes:[PROJECT_V2_ITEM_STATUS_CHANGED_EVENT,ASSIGNED_EVENT,CLOSED_EVENT,REOPENED_EVENT]){{totalCount nodes{{"
    "__typename ... on ProjectV2ItemStatusChangedEvent{createdAt previousStatus status project{number}} "
    "... on AssignedEvent{createdAt assignee{... on User{login}}} ... on ClosedEvent{createdAt stateReason} "
    "... on ReopenedEvent{createdAt}}}"
)
CONTENT = (
    "... on Issue{id number title url createdAt closedAt issueType{name} labels(first:20){nodes{name}} "
    "closedByPullRequestsReferences(first:5){nodes{number url}}}"
)
# PROJECT_TOKEN (project scope only) gets timeline events silently left out of large queries: nested in the board's
# 100 items it lost 231, 50 issues per query lost 2, 10 per query lost none (iter-99 test runs, #719).
# shortcut: batch size found by trial; compare a CI run with a repo-scoped local run if rows look sparse again.
BATCH = 10


def fetch_board(owner, iteration=None):
    """(board, item nodes) through `gh api graphql`, or None when there is no such board."""
    board = current_board(owner, iteration)
    if not board:
        return None
    items = list(board_items(owner, board["number"], CONTENT))
    issues = [item["content"] for item in items if (item["content"] or {}).get("id")]
    for i in range(0, len(issues), BATCH):
        batch = issues[i:i + BATCH]
        ids = json.dumps([issue["id"] for issue in batch])
        nodes = gql("{nodes(ids:" + ids + "){... on Issue{" + TIMELINE + "}}}")["nodes"]
        for issue, node in zip(batch, nodes):
            issue["timelineItems"] = node["timelineItems"]
    return board, items


def is_story(issue):
    return "user-story" in labels(issue) and "epic" not in labels(issue)


def statuses(issue, number):
    """The issue's status changes on board number, oldest first. GitHub's timestamps sort as text."""
    return sorted((e for e in issue["timelineItems"]["nodes"]
                   if e["__typename"] == "ProjectV2ItemStatusChangedEvent" and e["project"]["number"] == number),
                  key=lambda e: e["createdAt"])


def dropped(issue, at):
    """Whether the issue stood closed as not planned or a duplicate at time at: dropped from the iteration, not begun."""
    last = None
    for e in sorted((e for e in issue["timelineItems"]["nodes"]
                     if e["__typename"] in ("ClosedEvent", "ReopenedEvent") and e["createdAt"] <= at),
                    key=lambda e: e["createdAt"]):
        last = e
    return last is not None and last.get("stateReason") in ("NOT_PLANNED", "DUPLICATE")


def time_t(items, number):
    """One second before the first story on board number left To do, or None while none has. A story closed as not
    planned or a duplicate leaves To do for Done through the board's workflow, but no work began: it does not count."""
    left = [e["createdAt"] for item in items if is_story(item["content"] or {})
            for e in statuses(item["content"], number)
            if e["previousStatus"] == "To do" and e["status"] != "To do" and not dropped(item["content"], e["createdAt"])]
    if not left:
        return None
    first = datetime.strptime(min(left), "%Y-%m-%dT%H:%M:%SZ")
    return (first - timedelta(seconds=1)).strftime("%Y-%m-%dT%H:%M:%SZ")


def row(item, number, t):
    issue, estimate = item["content"], (item["estimate"] or {}).get("number")
    events = statuses(issue, number)
    if issue["timelineItems"]["totalCount"] > EVENTS:
        warn(f"Board history: #{issue['number']} has more than {EVENTS} events; only the first {EVENTS} are replayed.")

    def first(name):
        return next((e["createdAt"] for e in events if e["status"] == name), None)

    assignment = next((e for e in issue["timelineItems"]["nodes"]
                       if e["__typename"] == "AssignedEvent" and (e["assignee"] or {}).get("login")), None)
    at_t = None
    if t is not None and item["createdAt"] <= t:
        at_t = next((e["status"] for e in reversed(events) if e["createdAt"] <= t), "No status")
    return {
        "issue": issue["number"], "title": issue["title"], "url": issue["url"], "joined": item["createdAt"],
        "first_in_progress": first("In progress"), "first_done": first("Done"),
        "first_assigned": assignment and {"at": assignment["createdAt"], "login": assignment["assignee"]["login"]},
        "prs": issue["closedByPullRequestsReferences"]["nodes"],
        "estimate": None if estimate is None else (int(estimate) if estimate == int(estimate) else estimate),
        "opened": issue["createdAt"], "closed": issue["closedAt"], "status_at_t": at_t,
    }


def history_rows(items, number, t):
    """(story rows, technical work rows), in board order."""
    issues = [item for item in items if item["content"]]
    stories = [row(item, number, t) for item in issues if is_story(item["content"])]
    technical = [row(item, number, t) for item in issues
                 if (item["content"].get("issueType") or {}).get("name") in ("Task", "Bug")]
    return stories, technical


def render_markdown(title, iteration, t, stories, technical):
    if t is None:
        header = "No story has left To do yet, so there is no T and no status at T."
    else:
        later = sum(1 for r in stories if r["joined"] > t and r["joined"][:10] == t[:10])
        header = (f"T = {t}, one second before the first story left To do. "
                  f"{later} {'story' if later == 1 else 'stories'} joined later that day, after work had begun.")
    lines = ["## Board history", "",
             f"The board {title}, rebuilt from GitHub's recorded timeline events. Do not edit: CI writes it.", "",
             header + " Estimates are current values: the timeline does not record estimate changes.", ""]
    for heading, rows in ((f"Iteration {iteration} board", stories), ("Technical work", technical)):
        lines += [f"### {heading}", "",
                  "| Issue | Joined | First In progress | First Done | First assigned | PR | Estimate | Status at T |",
                  "| --- | --- | --- | --- | --- | --- | --- | --- |"]
        for r in rows:
            assigned = f"{r['first_assigned']['at']} @{r['first_assigned']['login']}" if r["first_assigned"] else ""
            prs = ", ".join(f"[#{p['number']}]({p['url']})" for p in r["prs"])
            at_t = r["status_at_t"] or ("" if t is None else "Not on the board")
            lines.append(f"| [#{r['issue']}]({r['url']}) {cell(r['title'])} | {r['joined']} | "
                         f"{r['first_in_progress'] or ''} | {r['first_done'] or ''} | {assigned} | {prs} | "
                         f"{'' if r['estimate'] is None else r['estimate']} | {at_t} |")
        lines.append("")
    return "\n".join(lines)


def main(argv=None, fetch_board=fetch_board):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("out", type=Path, help="the directory to write board-history.md and board-history.json into")
    parser.add_argument("--repo", required=True, help="OWNER/REPO")
    parser.add_argument("--iteration", type=int, help="the board's iteration number; default: the open board")
    args = parser.parse_args(argv)
    # One view among many: a failed board read warns and publishes the rest, never fails it.
    try:
        found = fetch_board(args.repo.split("/")[0], args.iteration)
    except READ_ERRORS as error:
        warn(f"No board history: reading the board failed: {error!r}")
        return 0
    if found is None:
        warn(f"No board history: no board for iteration {args.iteration}." if args.iteration is not None
             else "No board history: no open iteration board.")
        return 0
    board, items = found
    t = time_t(items, board["number"])
    print(f"T = {t}" if t else "T = none: no story has left To do yet")
    stories, technical = history_rows(items, board["number"], t)
    iteration = board["title"].rsplit(" ", 1)[-1]
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "board-history.json").write_text(json.dumps(
        {"project": board["title"], "t": t, "stories": stories, "technical_work": technical}, indent=2) + "\n")
    (args.out / "board-history.md").write_text(render_markdown(board["title"], iteration, t, stories, technical))
    return 0


if __name__ == "__main__":
    sys.exit(main())
