import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.app import main


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main, "key", None)
    return TestClient(main.app)


def test_health(client):
    assert client.get("/api/health").json() == {"gemini": False, "model": None}


@pytest.mark.parametrize("endpoint", ["explain", "plan", "experiment-command"])
def test_offline(client, endpoint):
    url = f"/api/ai/{endpoint}"
    request = {"context": "{}", "question": "Which target?"}
    assert client.post(url, json=request).status_code == 503
    assert client.post(url, json={**request, "battery": 20}).status_code == 422
    assert client.post(url, json={**request, "context": "x"*12001}).status_code == 422


def test_strict_tools():
    for action, target in [("move_to", "1"), ("move_to", -1), ("warp", 1)]:
        with pytest.raises(ValidationError):
            main.Decision(action=action, target=target)
    with pytest.raises(ValidationError):
        main.Decision(action="move_to", target=2, battery=100)


def test_parameter_validation():
    for label, value in [("Battery", 20), ("Speed", float("nan")), ("Launch height", 900)]:
        with pytest.raises(ValidationError):
            main.Change(parameter=label, value=value)
