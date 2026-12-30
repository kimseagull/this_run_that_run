"""포트 단위 케이블 검증. 기존 케이블 ID 방식과 병행."""
from app.catalog import CABLES, PARTS
from app.services.spec_extensions import PART_PORTS, PERIPHERALS, LINK_TYPES

def check_connections(build, chosen):
    if build.connections is None:
        missing = sorted(set(CABLES[:5])-set(build.cables))
        return {"mode":"legacy","missing":missing,"issues":[],"links":[],
                "note":"기존 ID 연결 표시만 검사. 포트 검증은 connections 사용."}
    devices = {"outlet":{"ac":("AC","out","AC")}}
    for kind, spec in chosen.items():
        devices[kind] = PART_PORTS.get(spec["id"], {})
    issues=[]
    peripherals = build.peripherals or {}
    for name, model in peripherals.items():
        if name in PARTS or name=="outlet" or model not in PERIPHERALS:
            issues.append(dict(code="invalid_peripheral",target=name,message="주변기기 ID 또는 모델 오류"))
        else:
            devices[name] = PERIPHERALS[model]
    occupied=set(); good=[]; links=[]
    for i, link in enumerate(build.connections):
        a=(link.source,link.source_port); b=(link.target,link.target_port)
        pa=devices.get(a[0],{}).get(a[1]); pb=devices.get(b[0],{}).get(b[1])
        cable=LINK_TYPES.get(link.cable)
        code=None
        if not pa or not pb: code="unknown_port"
        elif not cable: code="unknown_cable"
        elif a[0]==b[0]: code="self_connection"
        elif pa[1]!="out" or pb[1]!="in": code="wrong_direction"
        elif (pa[0],pb[0],pa[2])!=cable or pa[2]!=pb[2]: code="incompatible_port"
        elif a in occupied or b in occupied: code="port_already_used"
        if code:
            issues.append(dict(code=code,target=str(i),message=f"연결 {i+1}: {code}"))
        else:
            occupied.update((a,b)); good.append((a,b))
        links.append(dict(index=i,valid=code is None,error=code,**link.model_dump()))
    # 허브는 upstream 연결이 있어야 외부 기기를 실제 사용 가능하다고 표시.
    reachable={"board","gpu","psu","outlet"}; changed=True
    while changed:
        before=len(reachable)
        for a,b in good:
            if a[0] in reachable: reachable.add(b[0])
        changed=len(reachable)>before
    for a,b in good:
        if peripherals.get(a[0])=="hub" and a[0] not in reachable:
            issues.append(dict(code="hub_not_connected",target=a[0],message="허브 upstream 미연결"))
    def attached(src, sp, dst, dp):
        return ((src,sp),(dst,dp)) in good
    present=set()
    if attached("outlet","ac","psu","ac"): present.add("power")
    if attached("psu","atx","board","atx"): present.add("board_power")
    cpu_ports=[p for p,v in devices.get("board",{}).items() if v[0]=="EPS8" and v[1]=="in"]
    if cpu_ports and all(any(a[0]=="psu" and b==("board",p) for a,b in good) for p in cpu_ports): present.add("cpu_power")
    needed=[p for p,v in devices.get("gpu",{}).items() if v[0]=="PCIE8"]
    if needed and all(any(a[0]=="psu" and b==("gpu",p) for a,b in good) for p in needed):
        present.add("gpu_power")
    if any(a[0]=="gpu" and peripherals.get(b[0])=="monitor" and b[0] in reachable for a,b in good):
        present.add("display")
    return {"mode":"ports","missing":sorted(set(CABLES[:5])-present),"issues":issues,"links":links,
            "note":"포트와 전송 방식 검사. 해상도, 대역폭, USB-PD 협상은 제외."}
