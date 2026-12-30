"""Server-only GenRank read client. Official contract: genrank.com/data/api.

The key is never returned to the browser. No synthetic answers or product-ID
mapping are supplied when the upstream is missing, unavailable or incompatible.
"""
import asyncio
import hashlib
import os
import time
from pathlib import Path
import httpx
from dotenv import dotenv_values
from fastapi import HTTPException

cache = {}
calls = {}
lock = asyncio.Lock()
ROOT = Path(__file__).resolve().parents[2]

def get_key():
    return (os.getenv("GENRANK_API_KEY") or dotenv_values(ROOT / ".env").get("GENRANK_API_KEY") or "").strip()

async def read_genrank(path, params, public_url):
    key = get_key()
    if not key:
        raise HTTPException(503, "서버 API 키 미설정")
    fingerprint = hashlib.sha256(key.encode()).hexdigest()
    cache_key = (fingerprint, path, tuple(sorted(params.items())))
    async with lock:
        now = time.monotonic()
        entry = cache.get(cache_key)
        if entry and now - entry[0] < 300:
            return {**entry[1], "cached": True}
        recent = [t for t in calls.get(fingerprint, []) if now - t < 60]
        if len(recent) >= 8:
            raise HTTPException(429, "조회 횟수가 많아요. 잠시 후 다시 시도해 주세요.", headers={"Retry-After": "60"})
        if len(calls) >= 100 and fingerprint not in calls:
            calls.pop(next(iter(calls)))
        calls[fingerprint] = [*recent, now]
        headers = {"Authorization": f"Bearer {key}"}
        if entry and entry[2]:
            headers["If-None-Match"] = entry[2]
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get("https://www.genrank.com/api/v2" + path,
                                            params={"language": "ko", **params}, headers=headers)
            if response.status_code == 304 and entry:
                body = {**entry[1], "cached": True}
            elif response.status_code == 200:
                data = response.json()
                if not isinstance(data, dict):
                    raise ValueError("Expected an object")
                body = {"source": "GenRank.com", "data": data,
                        "stale": response.headers.get("X-GenRank-Stale"),
                        "url": public_url, "cached": False}
            else:
                status = response.status_code
                messages = {401: "GenRank API 키가 유효하지 않습니다.",
                            403: "GenRank API 접근 권한이 없습니다.",
                            404: "GenRank에서 해당 항목을 찾지 못했습니다.",
                            429: "GenRank 조회 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
                            503: "GenRank 서비스가 일시적으로 응답하지 않습니다."}
                retry = response.headers.get("Retry-After", "60")
                retry = retry if retry.isdigit() else "60"
                raise HTTPException(status if status in messages else 502,
                                    messages.get(status, "GenRank 호출 실패"),
                                    headers={"Retry-After": retry} if status in (429, 503) else None)
        except (httpx.HTTPError, ValueError):
            raise HTTPException(502, "GenRank 연결 또는 응답 형식 오류")
        if len(cache) >= 100 and cache_key not in cache:
            cache.pop(next(iter(cache)))
        cache[cache_key] = (now, body, response.headers.get("ETag") or (entry[2] if entry else None))
        return body
