"""Errors raised by the models and services. shared/error_handlers.py turns them into responses."""


class ValidationError(Exception):
    """The request breaks a business rule. Returned as 400."""


class NotFoundError(Exception):
    """The requested resource does not exist. Returned as 404."""


class AuthenticationError(Exception):
    """No valid access token: the caller is not logged in. Returned as 401."""


class ForbiddenError(Exception):
    """The caller is logged in but may not do this. Returned as 403."""


class ConflictError(Exception):
    """The request conflicts with the resource's current state. Returned as 409."""
