"""Formatting helpers for API JSON responses."""

from datetime import UTC, datetime


def utc_iso(value: datetime) -> str:
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z")
