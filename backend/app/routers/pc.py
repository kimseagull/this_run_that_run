from itertools import product
from fastapi import APIRouter, HTTPException, Query
from app.catalog import PARTS, PROGRAMS, CABLES
from app.schemas import Build
from app.services.simulation import inspect

router=APIRouter(tags=["PC assembly"])
@router.get('/api/catalog')
def catalog(): return dict(parts=PARTS,programs=PROGRAMS,cables=CABLES)
@router.post('/api/check')
def check(b:Build): return inspect(b)
@router.get('/api/recommend')
def recommend(budget:int=Query(ge=0,le=100000000)):
    candidates=[]
    for items in product(*PARTS.values()):
        b=Build(parts=dict(zip(PARTS,[x['id'] for x in items])))
        r=inspect(b)
        if not r['errors'] and r['price']<=budget:
            score=sum(x.get('score',0) for x in items)+r['ram']+r['vram']
            candidates.append((score,-r['price'],b))
    if not candidates: raise HTTPException(404,'예산 내 호환 구성 없음')
    return max(candidates,key=lambda x:x[:2])[2]
