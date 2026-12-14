"""Provider doubles only. Real calls live in live_upgrade.py."""
import asyncio
import json
import pytest
from backend.app import providers as p, main

@pytest.fixture(autouse=True)
def fake(monkeypatch):
    async def tags():
        return ["phi4-mini:latest"]
    async def valid(*args):
        return json.dumps(dict(action="move_to",target=1))
    monkeypatch.setattr(p,"installed",tags)
    monkeypatch.setattr(p,"ollama",valid)
    monkeypatch.setattr(p,"gemini",valid)
    monkeypatch.setattr(p,"RETRIES",0)
    monkeypatch.delenv("OLLAMA_MODEL", raising=False)
    p.blocked.clear()
    p.cache.clear()

def call(mode="auto", local=""):
    return asyncio.run(p.route(mode,local,"mock","cloud","instruction","question",main.Decision))

def test_preference():
    assert call()["provider"]=="ollama"
    assert call("gemini")["provider"]=="gemini"
    assert call(local="missing")["provider"]=="gemini"
    with pytest.raises(RuntimeError):call("offline")
    with pytest.raises(RuntimeError):call("ollama","missing")

@pytest.mark.parametrize("failure",[asyncio.TimeoutError,ConnectionError,ValueError])
def test_circuit(monkeypatch,failure):
    valid=p.ollama
    async def fail(*args):raise failure()
    monkeypatch.setattr(p,"ollama",fail)
    with pytest.raises(RuntimeError):call("ollama")
    assert "cooling" in call()["failures"][0]
    monkeypatch.setattr(p,"ollama",valid)
    p.blocked[("ollama","phi4-mini:latest")]=0
    assert call()["provider"]=="ollama"

def test_quota_invalid(monkeypatch):
    class Quota(Exception):
        code=429
    async def quota(*args):raise Quota()
    async def invalid(*args):return '{"action":"move_to","target":23}'
    monkeypatch.setattr(p,"gemini",quota)
    monkeypatch.setattr(p,"ollama",invalid)
    with pytest.raises(RuntimeError,match="invalid output.*quota"):call()

def test_cloud_fallback_and_cache(monkeypatch):
    async def fail(*args):raise ConnectionError()
    monkeypatch.setattr(p,"gemini",fail)
    async def ask():return await p.route("auto","","mock","cloud","s","q",None)
    assert asyncio.run(ask())["provider"]=="ollama"
    assert asyncio.run(ask())["cached"]
