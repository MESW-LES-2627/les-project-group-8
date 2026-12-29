"""Unit tests for the Cloudflare Workers entry point.

The Workers/Pyodide modules are not available under pytest, so they are stubbed here: these
tests check the glue in worker.py, not the runtime."""

import asyncio
import json
import logging
import sys
import types
from types import SimpleNamespace

import jwt
import pytest


class FakeResponse:
    def __init__(self, body=None, status=200):
        self.body = body
        self.status = status

    @staticmethod
    def json(data, status=200):
        return FakeResponse(data, status)


class FakeWorkerEntrypoint:
    def __init__(self, env=None):
        self.env = env


class FakeFetchResponse:
    def __init__(self, text="", ok=True, status=200):
        self._text = text
        self.ok = ok
        self.status = status

    def text(self):
        return self._text


@pytest.fixture
def worker(monkeypatch):
    js = types.ModuleType("js")
    js.Object = SimpleNamespace(fromEntries=object())
    js.fetch = lambda *args: None
    monkeypatch.setitem(sys.modules, "js", js)

    ffi = types.ModuleType("pyodide.ffi")
    ffi.run_sync = lambda value: value
    ffi.to_js = lambda value, **kwargs: ("to_js", value, kwargs)
    pyodide = types.ModuleType("pyodide")
    pyodide.__path__ = []
    pyodide.ffi = ffi
    monkeypatch.setitem(sys.modules, "pyodide", pyodide)
    monkeypatch.setitem(sys.modules, "pyodide.ffi", ffi)

    workers = types.ModuleType("workers")
    workers.Response = FakeResponse
    workers.WorkerEntrypoint = FakeWorkerEntrypoint
    workers.wsgi = SimpleNamespace(fetch=None)
    monkeypatch.setitem(sys.modules, "workers", workers)

    monkeypatch.delitem(sys.modules, "worker", raising=False)
    import worker as worker_module

    yield worker_module
    monkeypatch.delitem(sys.modules, "worker", raising=False)


def test_fetch_data_converts_headers_for_js_fetch(worker, monkeypatch):
    calls = []

    def fetch(uri, options):
        calls.append((uri, options))
        return FakeFetchResponse(text=json.dumps({"keys": []}))

    monkeypatch.setattr(worker.js, "fetch", fetch)
    client = worker.WorkersJWKClient("https://example.test/jwks", headers={"X-Test": "1"})

    assert client.fetch_data() == {"keys": []}
    assert calls == [
        (
            "https://example.test/jwks",
            ("to_js", {"headers": {"X-Test": "1"}}, {"dict_converter": worker.js.Object.fromEntries}),
        )
    ]
    assert client._last_successful_fetch is not None


def test_fetch_data_raises_on_http_error_without_recording_a_successful_fetch(worker, monkeypatch):
    monkeypatch.setattr(worker.js, "fetch", lambda uri, options: FakeFetchResponse(ok=False, status=503))
    client = worker.WorkersJWKClient("https://example.test/jwks")

    with pytest.raises(jwt.PyJWKClientConnectionError):
        client.fetch_data()
    assert client._last_successful_fetch is None


def test_fetch_data_raises_on_a_non_json_body_without_recording_a_successful_fetch(worker, monkeypatch):
    monkeypatch.setattr(worker.js, "fetch", lambda uri, options: FakeFetchResponse(text="<html>"))
    client = worker.WorkersJWKClient("https://example.test/jwks")

    with pytest.raises(jwt.PyJWKClientConnectionError):
        client.fetch_data()
    assert client._last_successful_fetch is None


def test_create_worker_app_rejects_missing_bindings(worker):
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        worker._create_worker_app(SimpleNamespace())


def test_fetch_returns_generic_500_and_logs_missing_bindings(worker, monkeypatch, caplog):
    monkeypatch.setattr(worker, "_app", None)
    monkeypatch.setattr(worker, "_request_lock", asyncio.Lock())
    entry = worker.Default(env=SimpleNamespace())

    with caplog.at_level(logging.ERROR, logger="worker"):
        response = asyncio.run(entry.fetch(object()))

    assert response.status == 500
    assert response.body == {"error": "Internal server error."}
    assert "DATABASE_URL" in caplog.text
    assert "JWKS_URL" in caplog.text
    assert worker._app is None


def test_fetch_builds_the_app_once_and_delegates_to_wsgi(worker, monkeypatch):
    app = object()
    request = object()
    env = SimpleNamespace(DATABASE_URL="postgresql://db", JWKS_URL="https://example.test/jwks")
    built = []
    calls = []

    def create_worker_app(received_env):
        built.append(received_env)
        return app

    async def fake_wsgi_fetch(received_app, received_request, received_env):
        calls.append((received_app, received_request, received_env))
        return "response"

    monkeypatch.setattr(worker, "_app", None)
    monkeypatch.setattr(worker, "_request_lock", asyncio.Lock())
    monkeypatch.setattr(worker, "_create_worker_app", create_worker_app)
    monkeypatch.setattr(worker.wsgi, "fetch", fake_wsgi_fetch)
    entry = worker.Default(env=env)

    async def two_requests():
        return await entry.fetch(request), await entry.fetch(request)

    assert asyncio.run(two_requests()) == ("response", "response")
    assert built == [env]
    assert calls == [(app, request, env), (app, request, env)]
