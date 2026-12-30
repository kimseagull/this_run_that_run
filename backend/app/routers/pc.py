from fastapi import APIRouter, Query
from typing import Literal
from app.catalog import PARTS, PROGRAMS, CABLES
from app.schemas import Build
from app.services.simulation import inspect
from app.services.recommendations import recommend as find_build, alternatives as find_alternatives
from app.services.spec_extensions import PART_PORTS, PERIPHERALS, LINK_TYPES, RECOMMENDED

router=APIRouter(tags=["PC assembly"])

# 카탈로그 원본과 기존 응답 키 유지 (백엔드 1)
@router.get('/api/catalog')
def catalog(): return dict(parts=PARTS,programs=PROGRAMS,cables=CABLES)

@router.get('/api/ports')
def ports():
    def serialize(collection):
        return {name:{p:{"connector":v[0],"direction":v[1],"protocol":v[2]} for p,v in ps.items()}
                for name,ps in collection.items()}
    return {"parts":serialize(PART_PORTS),"peripherals":serialize(PERIPHERALS),
            "outlet":{"ac":{"connector":"AC","direction":"out","protocol":"AC"}},
            "cables":{k:{"source_connector":v[0],"target_connector":v[1],"protocol":v[2]} for k,v in LINK_TYPES.items()},
            "recommended_requirements":RECOMMENDED,"data_notice":"공개 규격 기반 일부 논리 포트 및 예시 요구사양"}

@router.post('/api/check')
def check(b:Build): return inspect(b)

@router.get('/api/recommend')
def recommend(budget:int=Query(ge=0,le=100000000), catalog_type:Literal["reference","demo"]="reference"):
    return find_build(budget,catalog_type)

@router.post('/api/alternatives')
def alternatives(b:Build,limit:int=Query(default=5,ge=1,le=20)):
    return find_alternatives(b,limit)

@router.post('/api/compare-ai')
def compare_ai(b:Build):
    r=inspect(b)
    return {"comparisons":r["ai_verification"],"data_notice":r["data_notice"]}
