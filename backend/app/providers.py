"""Local and cloud adapters. No endpoint or prompt can be supplied as code."""
import asyncio
import os
import time
from collections import OrderedDict
from urllib.parse import urlsplit

import httpx
from google import genai
from google.genai import types
from pydantic import ValidationError

URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
if urlsplit(URL).hostname not in ("127.0.0.1", "::1", "localhost") or urlsplit(URL).scheme != "http":
    raise RuntimeError("Ollama requires loopback HTTP")
TIMEOUT = max(2, min(60, float(os.getenv("AI_TIMEOUT_SECONDS") or 45)))
RETRIES = max(0, min(1, int(os.getenv("AI_MAX_RETRIES") or 1)))
DEFAULT = os.getenv("AI_PROVIDER") or "auto"
local_lock = asyncio.Lock()
blocked = {}
cache = OrderedDict()
pending = {}


async def installed():
    try:
        async with httpx.AsyncClient(trust_env=False, timeout=1.5) as client:
            tags = (await client.get(URL + "/api/tags")).raise_for_status().json()
            return [m["name"] for m in tags["models"] if "cloud" not in m["name"]]
    except Exception:
        return []


def preferred(tags):
    return os.getenv("OLLAMA_MODEL") or ("phi4-mini:latest" if "phi4-mini:latest" in tags else "")


async def ollama(name, key, system, prompt, schema):
    body = dict(model=name, stream=False, keep_alive="5m",
                options=dict(num_ctx=4096, num_predict=256, temperature=0),
                messages=[dict(role="system", content=system), dict(role="user", content=prompt)])
    if name.startswith("qwen3"):
        body["think"] = False
    if schema:
        body["format"] = schema.model_json_schema()
    async with local_lock, httpx.AsyncClient(trust_env=False, timeout=TIMEOUT) as client:
        response = await client.post(URL + "/api/chat", json=body)
        return response.raise_for_status().json()["message"]["content"]


async def gemini(name, key, system, prompt, schema):
    options = dict(system_instruction=system, max_output_tokens=1024, temperature=0)
    if name.startswith("gemini-3"):
        options["thinking_config"] = types.ThinkingConfig(thinking_level="LOW")
    if schema:
        options.update(response_mime_type="application/json", response_json_schema=schema.model_json_schema())
    async with genai.Client(api_key=key, http_options=types.HttpOptions(
            timeout=int(TIMEOUT*1000), retry_options=types.HttpRetryOptions(attempts=1))).aio as client:
        result = await client.models.generate_content(
            model=name, contents=prompt, config=types.GenerateContentConfig(**options))
        return result.text


def classify(exc):
    if isinstance(exc, (asyncio.TimeoutError, httpx.TimeoutException)):
        return "timeout"
    if isinstance(exc, (ValidationError, ValueError, KeyError, TypeError)):
        return "invalid output"
    code = getattr(exc, "code", None) or getattr(getattr(exc, "response", None), "status_code", None)
    return {429: "quota", 401: "credentials", 403: "credentials", 400: "request rejected",
            404: "model missing", 504: "timeout"}.get(code, "connection or service error")


async def infer(provider, name, key, system, prompt, schema):
    token = (provider, name, system, prompt)
    now = time.monotonic()
    if not schema and token in cache and now - cache[token][0] < 300:
        return cache[token][1], True
    if token not in pending:
        async def run():
            raw = await asyncio.wait_for((ollama if provider == "ollama" else gemini)(
                name, key, system, prompt, schema), TIMEOUT)
            if not raw or not raw.strip():
                raise ValueError()
            data = schema.model_validate_json(raw).model_dump() if schema else {"text": raw[:2200]}
            if not schema:
                cache[token] = (time.monotonic(), data)
                if len(cache) > 32:
                    cache.popitem(last=False)
            return data
        pending[token] = [asyncio.create_task(run()), 0]
    job = pending[token]
    job[1] += 1
    try:
        return await asyncio.shield(job[0]), False
    finally:
        job[1] -= 1
        if not job[1]:
            pending.pop(token, None)
            job[0].cancel()


async def route(mode, local, key, cloud, system, prompt, schema):
    start = time.monotonic()
    errors = []
    order = ["ollama", "gemini"] if schema else ["gemini", "ollama"]
    for provider in (order if mode == "auto" else [mode]):
        if provider == "offline":
            break
        name = cloud
        if provider == "ollama":
            tags = await installed()
            name = local or preferred(tags)
            if name not in tags:
                errors.append("Ollama unavailable or model missing")
                continue
        elif not key:
            errors.append("Gemini not configured")
            continue
        identity = (provider, name)
        if mode == "auto" and blocked.get(identity, 0) > time.monotonic():
            errors.append(provider + " cooling down")
            continue
        for attempt in range(RETRIES + 1):
            try:
                data, cached = await infer(provider, name, key, system, prompt, schema)
                blocked.pop(identity, None)
                return dict(**data, provider=provider, model=name, cached=cached, failures=errors,
                            ms=round((time.monotonic()-start)*1000))
            except Exception as exc:
                reason = classify(exc)
                if attempt < RETRIES and reason == "connection or service error":
                    await asyncio.sleep(.45)
                    continue
                blocked[identity] = time.monotonic() + 60
                errors.append(provider + " " + reason)
                break
    raise RuntimeError(" · ".join(errors) or "Offline scientific mode")
