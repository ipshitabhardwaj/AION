"""Run from the repository root. Never write credentials or exception strings."""
import asyncio
import json
import time

from google import genai
from google.genai import types
from backend.app import main

async def run():
    model = main.model
    configured = bool(main.key)
    print(json.dumps(dict(model=model, configured=configured)), flush=True)
    # An explicit invalid credential exercises a real rejection when no key exists.
    credential = main.key or 'AION-INVALID-CREDENTIAL'
    opts = types.HttpOptions(timeout=30000, retry_options=types.HttpRetryOptions(attempts=1))
    async with genai.Client(api_key=credential, http_options=opts).aio as c:
        for kind in ['metadata','generation']:
            start=time.monotonic()
            try:
                if kind=='metadata':
                    response = await c.models.get(model=model)
                    info = {'name':response.name,'supported':response.supported_actions}
                else:
                    response = await c.models.generate_content(model=model,contents='Why does Venus have a high mean surface temperature? Reply in one sentence.',
                        config=types.GenerateContentConfig(thinking_config=types.ThinkingConfig(thinking_level="LOW")) if model.startswith("gemini-3") else None)
                    info = {'text':response.text}
            except Exception as exc:
                info={'exception':type(exc).__name__, 'code':getattr(exc,'code',None), 'status':getattr(exc,'status',None)}
            print(json.dumps({'request':kind,'s':round(time.monotonic()-start,2),**info},default=str), flush=True)

if __name__ == "__main__":
    asyncio.run(run())
