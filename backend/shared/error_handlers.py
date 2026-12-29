"""HTTP layer for errors: how each one becomes a JSON response."""

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException, InternalServerError

from .errors import AuthenticationError, ConflictError, ForbiddenError, NotFoundError, ValidationError

# The body of every 500, so it never leaks internal details.
INTERNAL_ERROR = "Internal server error."


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(ValidationError)
    def validation_error(err):
        return jsonify(error=str(err)), 400

    @app.errorhandler(AuthenticationError)
    def authentication_error(_err):
        return jsonify(error="Authentication required."), 401

    @app.errorhandler(ForbiddenError)
    def forbidden_error(err):
        return jsonify(error=str(err)), 403

    @app.errorhandler(ConflictError)
    def conflict_error(err):
        return jsonify(error=str(err)), 409

    @app.errorhandler(NotFoundError)
    def not_found_error(err):
        return jsonify(error=str(err)), 404

    @app.errorhandler(HTTPException)
    def http_error(err):
        return jsonify(error=err.name), err.code

    @app.errorhandler(InternalServerError)
    def internal_server_error(_err):
        # Flask wraps an exception raised outside a view, such as a failed commit in shared/db.py,
        # in InternalServerError and logs it itself: answer it like any unexpected error.
        return jsonify(error=INTERNAL_ERROR), 500

    @app.errorhandler(Exception)
    def unexpected_error(err):
        app.logger.exception("Unhandled error")
        return jsonify(error=INTERNAL_ERROR), 500
