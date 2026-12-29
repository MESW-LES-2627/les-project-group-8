"""Cloudflare Workers entry point for the Flask backend.

Python Workers run on Pyodide without threads, so this entry point uses one Psycopg
connection per request (`DirectConnections`) instead of Gunicorn and `psycopg_pool`:
Supavisor already pools connections on Supabase's side. Configuration comes from Worker
bindings (`DATABASE_URL` secret and `JWKS_URL` var), not `os.environ`/`.env`, and Supabase's
JWKS is fetched with Workers' `fetch` API because PyJWT's urllib client cannot make HTTPS
requests inside Python Workers.

The app is built lazily on the first request so the deploy-time snapshot does not depend on
bindings being readable at module import.
"""

import asyncio
import json
import logging
import time

import js
import jwt
from pyodide.ffi import run_sync, to_js
from workers import Response, WorkerEntrypoint, wsgi

from app import create_app
from shared.auth import TokenVerifier
from shared.db import DirectConnections
from shared.error_handlers import INTERNAL_ERROR

logger = logging.getLogger(__name__)

# Synchronous database operations use JSPI stack switching, so serialize requests in an
# isolate as Cloudflare recommends for synchronous drivers.
_request_lock = asyncio.Lock()


class WorkersJWKClient(jwt.PyJWKClient):
    """PyJWKClient whose fetch_data uses Workers' fetch API instead of urllib."""

    def fetch_data(self):
        try:
            # A Python dict must be converted to a JS object, or its entries are lost.
            options = to_js({"headers": self.headers}, dict_converter=js.Object.fromEntries)
            response = run_sync(js.fetch(self.uri, options))
            if not response.ok:
                raise jwt.PyJWKClientConnectionError(
                    f'Fail to fetch data from the url, err: "HTTP {response.status}"'
                )
            text = run_sync(response.text())
            jwk_set = json.loads(str(text))
        except jwt.PyJWKClientConnectionError:
            raise
        except Exception as err:
            raise jwt.PyJWKClientConnectionError(
                f'Fail to fetch data from the url, err: "{err}"'
            ) from err
        self._last_successful_fetch = time.monotonic()
        return jwk_set


def _create_worker_app(env):
    database_url = getattr(env, "DATABASE_URL", None)
    jwks_url = getattr(env, "JWKS_URL", None)
    if not database_url or not jwks_url:
        raise RuntimeError(
            "Set DATABASE_URL (secret) and JWKS_URL (var) in this Worker's settings."
        )
    verifier = TokenVerifier.for_jwks_client(WorkersJWKClient(jwks_url))
    return create_app(db_pool=DirectConnections(database_url), token_verifier=verifier)


_app = None


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        global _app
        async with _request_lock:
            if _app is None:
                try:
                    _app = _create_worker_app(self.env)
                except Exception:
                    # Unexpected failures answer with the generic 500 (docs/architecture.md);
                    # the details, including missing binding names, are only logged.
                    logger.exception("Failed to initialize the Worker app")
                    return Response.json({"error": INTERNAL_ERROR}, status=500)
            return await wsgi.fetch(_app, request, self.env)
