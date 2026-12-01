"""HTTP layer for pools: parse the request, call the service, return JSON."""

from flask import Blueprint, jsonify, request

from shared.auth import LoginGuard
from users.models import User

from .presentation import bet_to_json, pool_to_json
from .service import PoolService


def create_pools_blueprint(service: PoolService, login_required: LoginGuard) -> Blueprint:
    blueprint = Blueprint("pools", __name__)

    @blueprint.get("/pools")
    def list_pools():
        return jsonify([pool_to_json(pool) for pool in service.list_pools()])

    @blueprint.get("/pools/<pool_id>")
    def get_pool(pool_id):
        return jsonify(pool_to_json(service.get_pool(pool_id)))

    @blueprint.post("/pools")
    @login_required
    def create_pool(current_user: User):
        pool = service.create_pool(request.get_json(silent=True), creator=current_user)
        return jsonify(pool_to_json(pool)), 201

    @blueprint.post("/pools/<pool_id>/bets")
    @login_required
    def create_bet(pool_id, current_user: User):
        bet = service.create_bet(pool_id, request.get_json(silent=True), creator=current_user)
        return jsonify(bet_to_json(bet)), 201

    return blueprint
