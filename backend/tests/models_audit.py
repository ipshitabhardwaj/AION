"""List available Flash models and time one short response per candidate."""
import asyncio
import json
import time
from google import genai
from google.genai import types
from backend.app import main

async def check():
    if not main.key:
        raise RuntimeError("Set the local Gemini key")
    options=types.HttpOptions(timeout=65000,retry_options=types.HttpRetryOptions(attempts=1))
    async with genai.Client(api_key=main.key,http_options=options).aio as client:
        models=[m.name[7:] async for m in await client.models.list() if "flash" in m.name and "generateContent" in (m.supported_actions or [])]
        print(json.dumps(models),flush=True)
        async def run(model):
            start=time.monotonic()
            try:
                result=await client.models.generate_content(model=model,contents="What makes Venus hotter than Mercury? Use a single sentence.",config=types.GenerateContentConfig(max_output_tokens=1024))
                info={'answer':result.text,'served':result.model_version}
            except Exception as exc:
                info={'type':type(exc).__name__,'code':getattr(exc,'code',None),'status':getattr(exc,'status',None)}
            print(json.dumps({'model':model,'s':round(time.monotonic()-start,2),**info}),flush=True)
        choices = [m for m in ['gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-3.6-flash','gemini-2.5-flash-lite'] if m in models and m!=main.model]
        await asyncio.gather(*(run(m) for m in [main.model,*choices[:1]]))
if __name__=='__main__':
    asyncio.run(check())
