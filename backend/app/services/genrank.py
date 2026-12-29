
import os
import time
import asyncio
import httpx

from fastapi import HTTPException

BASE_URL = "https://www.genrank.com/api/v2"

CACHE_TTL = 300
CACHE_LIMIT = 100
RATE_LIMIT = 8

cache = {}
calls = []
lock = asyncio.Lock()

CATEGORIES = {
    "computer": "products-electronics-computers",
    "gaming": "products-electronics-gaming",
}

QUESTIONS = {
    "cpu": "electronics-gaming-best-general-3",
    "gpu": "graphics-cards-offer-value-gamers-ko",
    "monitor": "electronics-gaming-best-general",
}


async def fetch_genrank(path, params):
    api_key = os.getenv("GENRANK_API_KEY")

    if not api_key:
        raise HTTPException(503, "서버 API 키 미설정")

    cache_key = (path, tuple(sorted(params.items())))

    async with lock:
        now = time.monotonic()
        entry = cache.get(cache_key)

        if entry and now - entry[0] < CACHE_TTL:
            return entry[1]

        calls[:] = [t for t in calls if now - t < 60]

        if len(calls) >= RATE_LIMIT:
            raise HTTPException(429, "잠시 후 다시 시도")

        calls.append(now)

        headers = {
            "Authorization": f"Bearer {api_key}"
        }

        if entry and entry[2]:
            headers["If-None-Match"] = entry[2]

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(
                    f"{BASE_URL}/{path}",
                    params=params,
                    headers=headers,
                )

            if response.status_code == 304 and entry:
                result = entry[1]

            elif response.status_code == 200:
                result = {
                    "source": "GenRank.com",
                    "data": response.json(),
                    "stale": response.headers.get(
                        "X-GenRank-Stale"
                    ),
                }

            elif response.status_code == 429:
                raise HTTPException(429, "GenRank 호출 제한")

            else:
                raise HTTPException(502, "GenRank 호출 실패")

        except (httpx.HTTPError, ValueError):
            raise HTTPException(
                502, "GenRank 연결 또는 응답 오류"
            )

        if cache_key not in cache and len(cache) >= CACHE_LIMIT:
            cache.pop(next(iter(cache)))

        etag = response.headers.get("ETag")

        if not etag and entry:
            etag = entry[2]

        cache[cache_key] = (
            time.monotonic(),
            result,
            etag,
        )

        return result
