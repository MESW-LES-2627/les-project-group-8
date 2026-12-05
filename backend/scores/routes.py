"""Public HTTP endpoint for pool leaderboards and combined Records."""

from flask import Blueprint, jsonify, request

from .models import UserRecord
from .service import ScoreService


def create_scores_blueprint(service: ScoreService) -> Blueprint:
    blueprint = Blueprint("scores", __name__)

    @blueprint.get("/pools/<pool_id>/leaderboard")
    def get_leaderboard(pool_id):
        return jsonify([
            {
                "user": {"id": entry.score.user_id, "name": entry.score.user_name},
                "wins": entry.score.wins,
                "losses": entry.score.losses,
                "rank": entry.rank,
            }
            for entry in service.get_leaderboard(pool_id)
        ])

    @blueprint.get("/users/<user_id>/record")
    def get_record(user_id):
        return jsonify(_record_to_json(service.get_record(user_id, request.args.getlist("pool"))))

    return blueprint


def _record_to_json(record: UserRecord) -> dict:
    return {
        "user": {"id": record.user_id, "name": record.user_name},
        "pools": [{"id": pool.id, "name": pool.name} for pool in record.pools],
        "wins": record.wins,
        "losses": record.losses,
    }
