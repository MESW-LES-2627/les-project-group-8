"""HTTP entry point for confirming a Bet's Resolution."""

from flask import Blueprint, jsonify, request

from pools.serializers import bet_to_json
from shared.auth import LoginGuard
from users.models import User

from .service import ResolutionService


def create_resolutions_blueprint(service: ResolutionService, login_required: LoginGuard) -> Blueprint:
    blueprint = Blueprint("resolutions", __name__)

    @blueprint.post("/pools/<pool_id>/bets/<bet_id>/resolve")
    @login_required
    def resolve_bet(pool_id: str, bet_id: str, current_user: User):
        bet, is_creator = service.resolve_bet(pool_id, bet_id, request.get_json(silent=True), current_user)
        return jsonify(bet_to_json(bet, include_pick_count=is_creator))

    return blueprint
