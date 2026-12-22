"""Test double for the clock. Used only by tests, never by the app."""

from datetime import datetime, timezone


class FakeClock:
    """The app's clock in tests: the real time until a test sets `now`."""

    def __init__(self):
        self.now: datetime | None = None

    def __call__(self) -> datetime:
        return self.now if self.now is not None else datetime.now(timezone.utc)
