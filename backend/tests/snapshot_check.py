"""Optional paid integration check using the saved anonymous simulation snapshot."""

import json
from pathlib import Path
from fastapi.testclient import TestClient
from backend.app import main


if __name__ == "__main__":
    log = Path("docs/audit/flash-lite-guides.jsonl")
    rows = [json.loads(s) for s in log.read_text("utf8").splitlines()]
    req = next(row["request"] for row in rows if row.get("kind") == "explain" and "result" in row["request"]["context"])
    req["context"] = json.dumps(req["context"])
    with TestClient(main.app) as client:
        for model in dict.fromkeys([main.model, "gemini-3.1-flash-lite"]):
            main.model = model
            response = client.post("/api/ai/explain", json={**req, "provider":"gemini"})
            print(json.dumps([model, response.status_code, response.json()]), flush=True)
