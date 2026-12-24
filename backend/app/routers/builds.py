import os, sqlite3, json, secrets
from pathlib import Path
from fastapi import APIRouter, HTTPException
from app.schemas import Build
from app.services.simulation import inspect

ROOT=Path(__file__).resolve().parents[2]
router=APIRouter(tags=["Saved builds"])
def db():
    con=sqlite3.connect(os.getenv('DATABASE_PATH',str(ROOT/'builds.db')))
    con.execute('CREATE TABLE IF NOT EXISTS builds (id TEXT PRIMARY KEY, body TEXT NOT NULL)'); return con
@router.post('/api/builds')
def save(b:Build):
    inspect(b); token=secrets.token_urlsafe(18)
    con=db()
    try:
        with con: con.execute('INSERT INTO builds VALUES (?,?)',(token,b.model_dump_json()))
    finally: con.close()
    return {'id':token}
@router.get('/api/builds/{token}')
def load(token:str):
    con=db()
    try: row=con.execute('SELECT body FROM builds WHERE id=?',(token,)).fetchone()
    finally: con.close()
    if not row: raise HTTPException(404,'구성 없음')
    return json.loads(row[0])
