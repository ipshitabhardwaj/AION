"""Serve an isolated build for browser tests, never the local .env or source tree."""
from pathlib import Path
import sys
import os
import uvicorn
from fastapi.staticfiles import StaticFiles
from backend.app.main import app

if __name__ == "__main__":
    app.router.routes[:] = [r for r in app.router.routes if getattr(r, "path", None) != ""]
    app.mount("/", StaticFiles(directory=Path(".check/audit/candidate" if os.environ.get("AION_CANDIDATE") else ".check/audit/production"), html=True))
    uvicorn.run(app, host="127.0.0.1", port=int(sys.argv[1]), access_log=False)
