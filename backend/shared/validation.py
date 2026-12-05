"""Small input checks reused by every module's service."""

import uuid

from .errors import ValidationError


def is_uuid(value) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except ValueError:
        return False


def require_json_object(payload) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")
    return payload


def accept_only(payload: dict, *fields: str) -> None:
    """Refuse any field the endpoint does not read, so a client never thinks it was used."""
    for field in payload:
        if field not in fields:
            raise ValidationError(f"Field '{field}' is not accepted.")


def required_text(payload: dict, field: str, max_length: int) -> str:
    value = payload.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValidationError(f"Field '{field}' cannot be empty.")
    value = value.strip()
    # Python's len counts code points, the unit our length limits use.
    if len(value) > max_length:
        raise ValidationError(f"Field '{field}' must be at most {max_length} characters.")
    if not _storable(value):
        raise ValidationError(f"Field '{field}' contains characters that cannot be saved.")
    return value


def _storable(value: str) -> bool:
    """Postgres text refuses NUL, and UTF-8 cannot encode a lone surrogate."""
    if "\x00" in value:
        return False
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True
