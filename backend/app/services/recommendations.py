"""참고 또는 이전 예시 카탈로그에서 호환 구성 검색. 추천은 구성 단위로 재검사한다."""
from math import prod
from itertools import product
from fastapi import HTTPException
from app.catalog import DEMO_PARTS
from app.reference_catalog import REFERENCE_PARTS
from app.schemas import Build
from app.services.simulation import inspect

MAX_COMBINATIONS=50000

def combinations(catalog):
    if prod(len(items) for items in catalog.values())>MAX_COMBINATIONS:
        raise HTTPException(503,"카탈로그 검색 범위 초과: 후보 사전 필터링이 필요합니다.")
    for items in product(*catalog.values()):
        yield dict(zip(catalog,[x["id"] for x in items]))

def recommend(budget, catalog_type="reference"):
    candidates=[]
    for parts in combinations(REFERENCE_PARTS if catalog_type == "reference" else DEMO_PARTS):
        build=Build(parts=parts)
        r=inspect(build)
        if r["hardware_compatible"] and r["price"]<=budget:
            # 기존 정책과 동일: CPU/GPU 예시 점수 + RAM/VRAM, 동점이면 저렴한 구성.
            score=sum(r["actual_specs"].values())
            candidates.append((score,-r["price"],build))
    if not candidates: raise HTTPException(404,"예산 내 호환 구성 없음")
    return max(candidates,key=lambda x:x[:2])[2].model_dump(include={"parts","cables","programs"})

def alternatives(build,limit):
    baseline=inspect(build)
    def problems(r):
        keys=[i["code"]+":"+i["target"] for i in r["hardware_issues"]]
        if not r["storage"]["fits_all"]: keys.append("storage")
        if r["budget"]["within_budget"] is False: keys.append("budget")
        for p in r["programs"]:
            keys.extend(p["id"]+":"+key for key in p["shortages"])
        keys.extend(i["code"]+":"+i["target"] for i in r["cable_validation"]["issues"])
        return keys
    original=problems(baseline)
    if not original:
        return {"needs_replacement":False,"reason":"부품 교체가 필요한 문제를 발견하지 못했습니다. 연결 누락은 별도 확인하세요.",
                "alternatives":[],"baseline_issues":[],"missing_cables":baseline["missing_cables"]}
    rows=[]
    baseline_missing=set(baseline["missing_cables"])
    for parts in combinations(REFERENCE_PARTS if any(x.startswith("ref-") for x in build.parts.values()) else DEMO_PARTS):
        changed=[{"kind":k,"from":build.parts.get(k),"to":v} for k,v in parts.items() if build.parts.get(k)!=v]
        if not changed: continue
        candidate=build.model_copy(update={"parts":parts,"ai_claims":None})
        r=inspect(candidate)
        if problems(r): continue
        # 현재 연결이 유효했던 구성에서 새 연결 누락이 발생하는 교체는 제외한다.
        if set(r["missing_cables"])-baseline_missing: continue
        entry={"parts":parts,"changes":changed,"price":r["price"],"price_difference":r["price"]-baseline["price"],
               "minimum_specs_met":all(p["minimum_met"] for p in r["programs"]),
               "remaining":r["remaining"],"hardware_compatible":r["hardware_compatible"],
               "budget":r["budget"],"missing_cables":r["missing_cables"],"boot":r["boot"],
               "resolved_issues":original}
        rows.append(entry)
    rows.sort(key=lambda x:(len(x["changes"]),x["price"],tuple(x["parts"].values())))
    return {"needs_replacement":True,"baseline_issues":original,
            "alternatives":rows[:limit],"candidate_count":len(rows),
            "missing_cables":baseline["missing_cables"],
            "reason":"교체 개수가 적고 총액이 낮은 순서. 최소 사양 기준이며 AI 주장 일치나 권장 사양은 보증하지 않습니다."
                     if rows else "현재 카탈로그, 예산 및 연결 조건에서 모든 문제를 해결하는 대체 구성 없음."}
