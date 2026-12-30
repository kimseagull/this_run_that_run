"""기존 공유 ID API와 호환되는 SQLite 저장, 결과 스냅샷 및 이미지."""
import os,sqlite3,json,secrets
from pathlib import Path
from html import escape
from fastapi import APIRouter,HTTPException
from fastapi.responses import Response
from app.schemas import Build
from app.services.simulation import inspect

ROOT=Path(__file__).resolve().parents[2]
router=APIRouter(tags=["Saved builds"])

def db():
    con=sqlite3.connect(os.getenv("DATABASE_PATH",str(ROOT/"builds.db")),timeout=5)
    try:
        con.execute("CREATE TABLE IF NOT EXISTS builds (id TEXT PRIMARY KEY, body TEXT NOT NULL)")
        con.execute("CREATE TABLE IF NOT EXISTS build_results (id TEXT PRIMARY KEY, result TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)")
        return con
    except Exception:
        con.close()
        raise

def save_body(b):
    data=b.model_dump(include={"parts","cables","programs"})
    data.update(b.model_dump(exclude_none=True,exclude={"parts","cables","programs"}))
    return data

@router.post('/api/builds')
def save(b:Build):
    result=inspect(b)
    token=secrets.token_urlsafe(18)
    try:
        con=db()
        try:
            with con:
                con.execute("INSERT INTO builds VALUES (?,?)",(token,json.dumps(save_body(b),ensure_ascii=False)))
                con.execute("INSERT INTO build_results (id,result) VALUES (?,?)",(token,json.dumps(result,ensure_ascii=False)))
        finally: con.close()
    except sqlite3.Error as e:
        raise HTTPException(503,"구성을 저장할 수 없습니다.") from e
    return {"id":token}

def get_saved(token):
    try:
        con=db()
        try:
            row=con.execute("SELECT body FROM builds WHERE id=?",(token,)).fetchone()
            snap=con.execute("SELECT result,created_at FROM build_results WHERE id=?",(token,)).fetchone()
        finally: con.close()
    except sqlite3.Error as e:
        raise HTTPException(503,"저장된 구성을 읽을 수 없습니다.") from e
    if not row: raise HTTPException(404,"구성 없음")
    return json.loads(row[0]),snap

@router.get('/api/builds/{token}')
def load(token:str):
    body,_=get_saved(token)
    return body

@router.get('/api/builds/{token}/result')
def saved_result(token:str):
    body,snap=get_saved(token)
    if snap: return {"id":token,"build":body,"result":json.loads(snap[0]),"snapshot":True,"created_at":snap[1]}
    # 기존 DB의 과거 데이터는 원래 결과가 없으므로 현재 기준 재검증으로 명시.
    return {"id":token,"build":body,"result":inspect(Build.model_validate(body)),"snapshot":False,"created_at":None}

@router.get('/api/builds/{token}/image')
def saved_image(token:str):
    saved=saved_result(token)
    r=saved["result"]
    # 실제 사용자 입력은 XML escape, 스크립트/외부 URL/외부 폰트 없음.
    lines=["이돌저돌 | PC 구성 검증",f"부팅 시뮬레이션: {'성공' if r['boot'] else '실패'}",
           f"본체 계획 가격: {r['price']:,}원",f"예상 소비전력 {r['watts']}W / 권장 파워 {r['required_watts']}W",
           f"RAM {r['ram']}GB / VRAM {r['vram']}GB",f"저장공간 {r['disk']}GB / 요청 후 잔여 {r['remaining']}GB"]
    lines += [f"{k}: {r.get('selected_parts',{}).get(k,{}).get('name',v)} ({v})" for k,v in saved["build"]["parts"].items()]
    lines += [f"{p['name']}: {'실행 가능' if p['runnable'] else '실행 조건 미충족'}" for p in r["programs"]]
    lines += ["※ 참고 모델·가상 검증 / 가격·성능은 계획용 가정"]
    h=76+len(lines)*37
    nodes=''.join(f'<text x="32" y="{50+i*37}" font-size="{26 if i==0 else 19}" fill="#14273f">{escape(str(line)[:120])}</text>' for i,line in enumerate(lines))
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="{h}" viewBox="0 0 900 {h}"><rect width="900" height="{h}" fill="#edf3fb"/>{nodes}</svg>'
    return Response(svg,media_type="image/svg+xml",headers={"Content-Disposition":'attachment; filename="idoljeodol-build.svg"',
                    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'none'; sandbox"})
