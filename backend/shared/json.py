"""Formatting helpers for API JSON responses."""

from datetime import datetime, timezone


def utc_iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
