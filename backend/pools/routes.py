"""HTTP layer for pools: parse the request, call the service, return JSON."""

from flask import Blueprint, jsonify, request

from shared.auth import LoginGuard, ViewerGuard
from shared.validation import accept_only, require_json_object
from users.models import User

from .listing import parse_pool_query
from .serializers import (
    bet_to_json,
    join_request_to_json,
    membership_to_json,
    pool_list_item_to_json,
    pool_to_json,
    pool_view_to_json,
)
from .service import PoolService


def create_pools_blueprint(
    service: PoolService, login_required: LoginGuard, viewer_optional: ViewerGuard
) -> Blueprint:
    blueprint = Blueprint("pools", __name__)

    @blueprint.get("/pools")
    @viewer_optional
    def list_pools(viewer: User | None):
        viewer_id = viewer.id if viewer else None
        items = service.list_pools(parse_pool_query(request.args), viewer_id)
        return jsonify([pool_list_item_to_json(item, viewer_id) for item in items])

    @blueprint.get("/pools/<pool_id>")
    @viewer_optional
    def get_pool(pool_id, viewer: User | None):
        return jsonify(pool_view_to_json(service.get_pool(pool_id), viewer.id if viewer else None))

    @blueprint.post("/pools")
    @login_required
    def create_pool(current_user: User):
        pool = service.create_pool(request.get_json(silent=True), creator=current_user)
        return jsonify(pool_to_json(pool, current_user.id)), 201

    @blueprint.post("/pools/<pool_id>/bets")
    @login_required
    def create_bet(pool_id, current_user: User):
        bet = service.create_bet(pool_id, request.get_json(silent=True), creator=current_user)
        return jsonify(bet_to_json(bet)), 201

    @blueprint.post("/pools/<pool_id>/requests")
    @login_required
    def request_join(pool_id, current_user: User):
        _require_empty_body()
        membership, created = service.request_join(pool_id, current_user)
        return jsonify(membership_to_json(str(pool_id), membership)), 201 if created else 200

    @blueprint.get("/pools/<pool_id>/requests")
    @login_required
    def list_requests(pool_id, current_user: User):
        return jsonify([join_request_to_json(item) for item in service.list_requests(pool_id, current_user)])

    @blueprint.delete("/pools/<pool_id>/requests/me")
    @login_required
    def cancel_request(pool_id, current_user: User):
        service.cancel_request(pool_id, current_user)
        return "", 204

    @blueprint.delete("/pools/<pool_id>/requests/<user_id>")
    @login_required
    def reject_request(pool_id, user_id, current_user: User):
        service.reject_request(pool_id, user_id, creator=current_user)
        return "", 204

    @blueprint.post("/pools/<pool_id>/requests/<user_id>/approve")
    @login_required
    def approve_request(pool_id, user_id, current_user: User):
        _require_empty_body()
        membership = service.approve_request(pool_id, user_id, creator=current_user)
        return jsonify(membership_to_json(str(pool_id), membership))

    @blueprint.delete("/pools/<pool_id>/members/me")
    @login_required
    def leave(pool_id, current_user: User):
        service.leave(pool_id, current_user)
        return "", 204

    return blueprint


def _require_empty_body() -> None:
    """The User acted on is in the path or the token, never in the body."""
    payload = request.get_json(silent=True)
    if payload is not None:
        accept_only(require_json_object(payload))
