from urllib.parse import quote
from fastapi import APIRouter, HTTPException, Path, Query
from app.services.genrank_client import read_genrank

router = APIRouter(tags=["GenRank"])
SLUG = r"^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$"

@router.get('/api/genrank')
async def genrank(q: str = Query('컴퓨터', min_length=2, max_length=100)):
    q = q.strip()
    if len(q) < 2:
        raise HTTPException(422, '검색어 2글자 이상')
    return await read_genrank('/categories', {'q': q, 'limit': 10}, 'https://www.genrank.com/ko-kr')

@router.get('/api/genrank/categories/{category_key}/questions')
async def questions(category_key: str = Path(pattern=SLUG)):
    key = quote(category_key, safe='')
    return await read_genrank(f'/categories/{key}/questions', {'limit': 20}, f'https://www.genrank.com/ko-kr/c/{key}')

@router.get('/api/genrank/questions/{question_slug}/results')
async def results(question_slug: str = Path(pattern=SLUG)):
    slug = quote(question_slug, safe='')
    return await read_genrank(f'/questions/{slug}/results', {}, f'https://www.genrank.com/ko-kr/q/{slug}')

