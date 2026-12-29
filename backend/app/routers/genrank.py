import os, time, asyncio
import httpx
from fastapi import APIRouter, HTTPException, Query

router=APIRouter(tags=["GenRank"])
cache={}; lock=asyncio.Lock(); calls=[]
@router.get('/api/genrank')
async def genrank(q:str=Query('computer',min_length=2,max_length=100)):
    q=q.strip().lower()
    if len(q)<2: raise HTTPException(422,'검색어 2글자 이상')
    key=os.getenv('GENRANK_API_KEY')
    if not key: raise HTTPException(503,'서버 API 키 미설정')
    async with lock:
        now=time.monotonic(); entry=cache.get(q)
        if entry and now-entry[0]<300: return entry[1]
        calls[:]=[t for t in calls if now-t<60]
        if len(calls)>=8: raise HTTPException(429,'잠시 후 다시 시도')
        calls.append(now)
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                headers={'Authorization':f'Bearer {key}'}
                if entry and entry[2]: headers['If-None-Match']=entry[2]
                res=await client.get('https://www.genrank.com/api/v2/categories',params={'language':'ko','q':q,'limit':10},headers=headers)
            if res.status_code==304 and entry: data=entry[1]
            elif res.status_code==200: data={'source':'GenRank.com','data':res.json(),'stale':res.headers.get('X-GenRank-Stale')}
            else: raise HTTPException(429 if res.status_code==429 else 502,'GenRank 호출 실패')
        except (httpx.HTTPError,ValueError): raise HTTPException(502,'GenRank 연결 또는 응답 오류')
        if len(cache)>=100: cache.pop(next(iter(cache)))
        cache[q]=(now,data,res.headers.get('ETag') or (entry[2] if entry else None)); return data

