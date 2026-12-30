"""백엔드 2 핵심 검증 엔진. 기존 응답 키와 단위를 유지한다."""
from fastapi import HTTPException
from app.catalog import PARTS, PROGRAMS, CABLES
from app.reference_catalog import REFERENCE_NOTICE
from app.services.spec_extensions import DEMO_SPEC, RECOMMENDED
from app.services.connections import check_connections
from app.services.ai_verification import compare_claims

OS_GB=40
POWER_MARGIN_PERCENT=125

def inspect(b):
    if set(b.parts)-set(PARTS) or set(b.cables)-set(CABLES) or set(b.programs)-set(PROGRAMS):
        raise HTTPException(422,'잘못된 구성 값')
    chosen={}; issues=[]
    def issue(code,target,message,level="error"):
        issues.append(dict(code=code,target=target,message=message,level=level))
    for kind,items in PARTS.items():
        item=next((x for x in items if x['id']==b.parts.get(kind)),None)
        if item: chosen[kind]={**DEMO_SPEC.get(item['id'],{}),**item}
        else: issue("missing_part" if kind not in b.parts else "invalid_part",kind,f'{kind}: 부품 미장착 또는 잘못된 ID')
    c=chosen
    reference = any(x.get("catalog_type")=="reference" for x in c.values())
    if reference and any(x.get("catalog_type")!="reference" for x in c.values()):
        issue("mixed_catalog","parts","실제 모델 참고 부품과 이전 예시 부품을 혼합할 수 없습니다.")
    def check(a,z,keys_a,keys_z,condition,code,msg):
        if a not in c or z not in c: return
        if any(k not in c[a] for k in keys_a) or any(k not in c[z] for k in keys_z):
            issue("unknown_"+code,a,f"{msg}: 확인에 필요한 사양 없음","warning")
        elif not condition(c[a],c[z]): issue(code,a,msg)
    check('cpu','board',['socket'],['socket'],lambda a,z:a['socket']==z['socket'],'cpu_socket','CPU 소켓 불일치')
    check('ram','board',['memory','sticks'],['memory','slots'],lambda a,z:a['memory']==z['memory'] and a['sticks']<=z['slots'],'ram_type_slots','RAM 규격 또는 슬롯 불일치')
    check('gpu','case',['mm'],['mm'],lambda a,z:a['mm']<=z['mm'],'gpu_length','GPU 장착 공간 부족')
    check('board','case',['form'],['forms'],lambda a,z:a['form'] in z['forms'],'board_form','메인보드 크기 불일치')
    check('cpu','cooler',['socket','watts'],['sockets','capacity'],lambda a,z:a['socket'] in z['sockets'] and a['watts']<=z['capacity'],'cooler_cpu','쿨러 호환 불가')
    check('cooler','case',['height_mm'],['cooler_mm'],lambda a,z:a['height_mm']<=z['cooler_mm'],'cooler_height','쿨러 장착 공간 부족')
    check('ssd','board',['interface'],['m2','ssd_interfaces'],lambda a,z:z['m2']>=1 and a['interface'] in z['ssd_interfaces'],'ssd_interface','M.2 슬롯 부족 또는 SSD 규격 불일치')
    check('psu','case',['form'],['psu_forms'],lambda a,z:a['form'] in z['psu_forms'],'psu_form','파워 규격 불일치')
    check('gpu','psu',['gpu_connectors'],['gpu_connectors'],lambda a,z:a['gpu_connectors']<=z['gpu_connectors'],'gpu_power_connectors','GPU 보조전원 커넥터 부족')
    # PSU 정격은 공급 용량이며 소비전력에 합산하지 않는다.
    components={k:v.get('watts',0) for k,v in c.items() if k not in ('psu','case')}
    unknown_watts=[k for k in components if 'watts' not in c[k]]
    for k in unknown_watts: issue("unknown_watts",k,"소비전력 자료 없음","warning")
    watts=sum(components.values())
    required=max((watts*POWER_MARGIN_PERCENT+99)//100, c.get("gpu",{}).get("min_psu_watts",0))
    psu=c.get('psu',{}).get('capacity')
    if psu is not None and psu<required:
        issue("power_capacity","psu","파워 용량 부족 (25% 여유 및 GPU 제조사 최소 파워 기준)")
    price=sum(x['price'] for x in c.values())
    budget_ok=None if b.budget is None else price<=b.budget
    cable=check_connections(b,c)
    hardware_errors=[i["message"] for i in issues if i["level"]=="error"]
    unknown=any(i["level"]=="warning" for i in issues)
    missing=cable["missing"]
    cable_errors=[i["message"] for i in cable["issues"]]
    # 부팅에는 구매 예산과 설치할 프로그램의 사양이 영향을 주지 않는다.
    disk=c.get('ssd',{}).get('gb',0)
    existing=b.existing_used_gb or 0
    requested=list(dict.fromkeys(b.programs))
    used=OS_GB+existing+sum(PROGRAMS[p]['disk'] for p in requested)
    free=disk-OS_GB-existing
    boot=not hardware_errors and not unknown and not missing and free>=0
    actual={k:c.get(part,{}).get(field,0) for k,part,field in
            [('ram','ram','gb'),('vram','gpu','vram'),('cpu','cpu','score'),('gpu','gpu','score')]}
    results=[]
    for p in requested:
        x=PROGRAMS[p]
        min_req={k:x[k] for k in actual}
        rec=x.get('recommended',RECOMMENDED.get(p))
        min_checks={k:dict(actual=v,required=min_req[k],passed=v>=min_req[k]) for k,v in actual.items()}
        recommended_checks=None if rec is None else {k:dict(actual=v,required=rec[k],passed=v>=rec[k]) for k,v in actual.items()}
        shortages=[k for k,v in min_checks.items() if not v['passed']]
        rec_shortages=None if recommended_checks is None else [k for k,v in recommended_checks.items() if not v['passed']]
        can_install=free>=x['disk']
        before=free
        if can_install: free-=x['disk']
        results.append(dict(id=p,name=x['name'],runnable=boot and can_install and not shortages,
            shortages=shortages, minimum_met=not shortages,
            recommended_met=None if rec_shortages is None else not rec_shortages and not shortages,
            recommended_shortages=rec_shortages,minimum_checks=min_checks,recommended_checks=recommended_checks,
            installed=can_install,storage_required_gb=x['disk'],free_before_gb=max(0,before),free_after_gb=max(0,free),
            reason_codes=([] if boot else ['boot_failed'])+([] if can_install else ['storage_insufficient'])+
                         (['minimum_specs_insufficient'] if shortages else [])))
    original_specs={k:next(x for x in PARTS[k] if x["id"]==v["id"]) for k,v in c.items()}
    claims=compare_claims(b.ai_claims,original_specs)
    power_status="unknown" if unknown_watts or psu is None or len(c)!=len(PARTS) else ("pass" if psu>=required else "fail")
    all_errors=hardware_errors+cable_errors
    ai_status = ("not_requested" if not claims else
                 "mismatch" if any(x["matches"] is False for x in claims) else
                 "unverified" if any(x["matches"] is None or not x["official_verified"] for x in claims) else "match")
    blocking=bool(all_errors or missing or free<0 or (used>disk) or budget_ok is False or
                  any(p["shortages"] for p in results) or ai_status=="mismatch")
    overall="fail" if blocking else ("incomplete" if unknown or ai_status=="unverified" else "pass")
    return dict(errors=all_errors,missing_cables=missing,boot=boot,watts=watts,required_watts=required,price=price,
        ram=actual['ram'],vram=actual['vram'],disk=disk,used=used,remaining=disk-used,programs=results,
        status=overall,
        hardware_issues=issues,hardware_compatible=not hardware_errors and not unknown,
        cable_validation=cable, power=dict(status=power_status,components_watts=components,estimated_watts=watts,
            margin_percent=POWER_MARGIN_PERCENT-100,required_watts=required,psu_watts=psu,
            headroom_watts=None if psu is None else psu-watts),
        storage=dict(capacity_gb=disk,os_gb=OS_GB,existing_used_gb=existing,requested_gb=used,
            projected_remaining_gb=disk-used,free_after_install_gb=max(0,free),fits_all=disk>=used),
        actual_specs=actual,selected_parts={k:{"id":v["id"],"name":v["name"]} for k,v in c.items()},budget=dict(limit=b.budget,total=price,within_budget=budget_ok,
            remaining=None if b.budget is None else b.budget-price),
        ai_verification=claims, ai_verification_status=ai_status, data_notice=REFERENCE_NOTICE if reference else "현재 기본 카탈로그 및 확장 자료는 시연용 가상 사양입니다. 실제 부팅과 성능을 보증하지 않습니다.")
