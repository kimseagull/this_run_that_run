"""GenRank HTTP contract tests. All upstream replies are fixtures, not live AI data."""
import httpx
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services import genrank_client as upstream

client = TestClient(app)

@pytest.fixture(autouse=True)
def isolate(monkeypatch):
    upstream.cache.clear()
    upstream.calls.clear()
    monkeypatch.setattr(upstream, "get_key", lambda: "unit-test-placeholder")

def mock_upstream(monkeypatch, payload, status=200, headers=None):
    recorded = []
    class FakeClient:
        def __init__(self, **kwargs): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *args): pass
        async def get(self, url, **kwargs):
            recorded.append((url, kwargs))
            return httpx.Response(status, json=payload, headers=headers or {})
    monkeypatch.setattr(upstream.httpx, "AsyncClient", FakeClient)
    return recorded

def test_missing_key(monkeypatch):
    monkeypatch.setattr(upstream, "get_key", lambda: "")
    for path in ['/api/genrank?q=computer', '/api/genrank/categories/computers/questions', '/api/genrank/questions/pc-choice/results']:
        r = client.get(path)
        assert r.status_code == 503 and r.json()['detail'] == '서버 API 키 미설정'

def test_categories_cache_and_server_key(monkeypatch):
    recorded = mock_upstream(monkeypatch, {'categories': [{'key':'computers','name_ko':'컴퓨터'}], 'total':1, 'meta':{}})
    r = client.get('/api/genrank', params={'q':'컴퓨터'})
    assert r.status_code == 200
    assert r.json()['data']['categories'][0]['key'] == 'computers'
    assert recorded[0][1]['params']['language'] == 'ko'
    assert recorded[0][1]['headers']['Authorization'] == 'Bearer unit-test-placeholder'
    assert 'unit-test-placeholder' not in r.text
    assert client.get('/api/genrank', params={'q':'컴퓨터'}).json()['cached'] is True
    assert len(recorded) == 1

def test_questions_and_answers_paths(monkeypatch):
    recorded = mock_upstream(monkeypatch, {'questions':[]})
    assert client.get('/api/genrank/categories/computers/questions').status_code == 200
    assert recorded[0][0] == 'https://www.genrank.com/api/v2/categories/computers/questions'
    assert recorded[0][1]['params']['limit'] == 20
    assert client.get('/api/genrank/questions/pc-choice/results').status_code == 200
    assert recorded[1][0].endswith('/questions/pc-choice/results')

@pytest.mark.parametrize('status', [401,403,404,429,503])
def test_upstream_errors_are_not_success(monkeypatch,status):
    mock_upstream(monkeypatch, {'error':'unavailable'}, status, {'Retry-After':'23'})
    r = client.get('/api/genrank?q=computer')
    assert r.status_code == status
    assert 'data' not in r.json()
    if status in (429,503): assert r.headers['retry-after'] == '23'

def test_invalid_response_and_slug_are_rejected(monkeypatch):
    recorded = mock_upstream(monkeypatch, ['unexpected'])
    assert client.get('/api/genrank?q=computer').status_code == 502
    assert client.get('/api/genrank/categories/bad.key/questions').status_code == 422
    assert len(recorded) == 1
