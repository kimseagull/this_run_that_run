from fastapi.testclient import TestClient
from app.main import app
from app.catalog import CABLES
from app.routers import genrank

client = TestClient(app)

def valid_build():
    r=client.get('/api/recommend',params={'budget':2000000})
    assert r.status_code==200
    b=r.json(); b['cables']=CABLES; b['programs']=['game']; return b

def test_health_catalog():
    assert client.get('/health').json()=={'status':'ok'}
    assert len(client.get('/api/catalog').json()['parts'])==8

def test_boot():
    r=client.post('/api/check',json=valid_build()).json()
    assert r['boot'] and r['programs'][0]['runnable']

def test_missing_cables():
    b=valid_build(); b['cables']=[]
    assert not client.post('/api/check',json=b).json()['boot']

def test_incompatible():
    b=valid_build(); b['parts'].update(cpu='c1',board='b2')
    assert 'CPU 소켓 불일치' in client.post('/api/check',json=b).json()['errors']

def test_save_load(tmp_path,monkeypatch):
    monkeypatch.setenv('DATABASE_PATH',str(tmp_path/'test.db'))
    b=valid_build(); r=client.post('/api/builds',json=b)
    assert r.status_code==200
    assert client.get('/api/builds/'+r.json()['id']).json()==b
    assert client.get('/api/builds/not-found').status_code==404

def test_no_key(monkeypatch):
    from app.services import genrank_client
    monkeypatch.delenv('GENRANK_API_KEY',raising=False)
    monkeypatch.setattr(genrank_client,'get_key',lambda:'')
    assert client.get('/api/genrank').status_code==503

def test_cors():
    r=client.options('/api/check',headers={'Origin':'http://localhost:5173','Access-Control-Request-Method':'POST'})
    assert r.headers['access-control-allow-origin']=='http://localhost:5173'

def test_frontend_cors_defaults():
    for origin in ['http://127.0.0.1:3000','http://127.0.0.1:3001','http://127.0.0.1:3100']:
        r=client.options('/api/check',headers={'Origin':origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'})
        assert r.status_code==200
        assert r.headers['access-control-allow-origin']==origin
    denied=client.options('/api/check',headers={'Origin':'https://unrelated.invalid','Access-Control-Request-Method':'POST'})
    assert 'access-control-allow-origin' not in denied.headers
