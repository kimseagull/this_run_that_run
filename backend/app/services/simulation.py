from fastapi import HTTPException
from app.catalog import PARTS, PROGRAMS, CABLES

def inspect(b):
    chosen={}; errors=[]
    for kind,items in PARTS.items():
        item=next((x for x in items if x['id']==b.parts.get(kind)),None)
        if item: chosen[kind]=item
        else: errors.append(f'{kind}: 부품 미장착 또는 잘못된 ID')
    if set(b.parts)-set(PARTS) or set(b.cables)-set(CABLES) or set(b.programs)-set(PROGRAMS): raise HTTPException(422,'잘못된 구성 값')
    c=chosen
    def check(a,z,condition,msg):
        if a in c and z in c and not condition(c[a],c[z]): errors.append(msg)
    check('cpu','board',lambda a,z:a['socket']==z['socket'],'CPU 소켓 불일치')
    check('ram','board',lambda a,z:a['memory']==z['memory'] and a['sticks']<=z['slots'],'RAM 규격 또는 슬롯 불일치')
    check('gpu','case',lambda a,z:a['mm']<=z['mm'],'GPU 장착 공간 부족')
    check('board','case',lambda a,z:a['form'] in z['forms'],'메인보드 크기 불일치')
    check('cpu','cooler',lambda a,z:a['socket'] in z['sockets'] and a['watts']<=z['capacity'],'쿨러 호환 불가')
    check('ssd','board',lambda a,z:z['m2']>=1,'M.2 슬롯 부족')
    watts=sum(x.get('watts',0) for x in c.values()); required=(watts*125+99)//100
    if 'psu' in c and c['psu']['capacity']<required: errors.append('파워 용량 부족 (25% 여유 기준)')
    missing=sorted(set(CABLES[:5])-set(b.cables)); disk=c.get('ssd',{}).get('gb',0); used=40+sum(PROGRAMS[p]['disk'] for p in set(b.programs)); ram=c.get('ram',{}).get('gb',0); vram=c.get('gpu',{}).get('vram',0)
    boot=not errors and not missing
    results=[]
    for p in sorted(set(b.programs)):
        x=PROGRAMS[p]; shortages=[k for k,v in dict(ram=ram,vram=vram,cpu=c.get('cpu',{}).get('score',0),gpu=c.get('gpu',{}).get('score',0)).items() if v<x[k]]
        results.append(dict(name=x['name'],runnable=boot and used<=disk and not shortages,shortages=shortages))
    return dict(errors=errors,missing_cables=missing,boot=boot,watts=watts,required_watts=required,price=sum(x['price'] for x in c.values()),ram=ram,vram=vram,disk=disk,used=used,remaining=disk-used,programs=results)
