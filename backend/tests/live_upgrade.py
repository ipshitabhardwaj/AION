"""Explicit live calls only. Run as python -m backend.tests.live_upgrade."""
from fastapi.testclient import TestClient
from backend.app import main
import time
import json
import sys

with TestClient(main.app) as client:
    for provider in sys.argv[1:]:
        for kind, question, context in [
            ("explain", "Why is it hotter than Mercury?", {"planet":"Venus"}),
            ("experiment-command", "Double stellar mass", [{"parameter":"Stellar mass","min":0.1,"max":4,"current":1}]),
            ("actions","Take me to Saturn",{"allowed":["Earth","Saturn","Mars","unsupported"]}),
            ("plan","Choose safe target",{"objective":"water","choices":[{"id":2,"water":True},{"id":3,"water":False}]})]:
            start=time.monotonic()
            r=client.post("/api/ai/"+kind,json=dict(provider=provider,question=question,context=json.dumps(context)))
            print(json.dumps([provider,kind,round(time.monotonic()-start,2),r.status_code,r.json()]),flush=True)
            if r.status_code != 200: break
