
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Path, Query
from app.services.genrank_client import read_genrank

router = APIRouter(tags=["GenRank"])

SLUG = r"^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$"

CATEGORIES = {
    "computer": "products-electronics-computers",
    "gaming": "products-electronics-gaming",
}

QUESTIONS = {
    "cpu": "electronics-gaming-best-general-3",
    "gpu": "graphics-cards-offer-value-gamers-ko",
    "monitor": "electronics-gaming-best-general",
}


# 기존 카테고리 검색 API
@router.get("/api/genrank")
async def genrank(
    q: str = Query("컴퓨터", min_length=2, max_length=100)
):
    q = q.strip()

    if len(q) < 2:
        raise HTTPException(422, "검색어 2글자 이상")

    return await read_genrank(
        "/categories",
        {"q": q, "limit": 10},
        "https://www.genrank.com/ko-kr",
    )


# 기존 카테고리별 질문 조회 API
@router.get("/api/genrank/categories/{category_key}/questions")
async def questions(
    category_key: str = Path(pattern=SLUG)
):
    key = quote(category_key, safe="")

    return await read_genrank(
        f"/categories/{key}/questions",
        {"limit": 20},
        f"https://www.genrank.com/ko-kr/c/{key}",
    )


# 기존 질문별 측정 결과 조회 API
@router.get("/api/genrank/questions/{question_slug}/results")
async def results(
    question_slug: str = Path(pattern=SLUG)
):
    slug = quote(question_slug, safe="")

    return await read_genrank(
        f"/questions/{slug}/results",
        {},
        f"https://www.genrank.com/ko-kr/q/{slug}",
    )


# 추가: 컴퓨터 및 게임 카테고리 질문 조회
@router.get("/api/genrank/questions")
async def get_questions(category: str = "gaming"):
    category_key = CATEGORIES.get(category)

    if not category_key:
        raise HTTPException(
            422, "지원하지 않는 카테고리"
        )

    return await questions(category_key)


# 추가: 카테고리별 실제 제품 순위 조회
@router.get("/api/genrank/rankings")
async def get_rankings(
    category: str = "gaming",
    limit: int = Query(20, ge=1, le=100),
):
    category_key = CATEGORIES.get(category)

    if not category_key:
        raise HTTPException(
            422, "지원하지 않는 카테고리"
        )

    return await read_genrank(
        f"/categories/{category_key}/rankings",
        {"limit": limit},
        f"https://www.genrank.com/ko-kr/c/{category_key}",
    )


# 추가: CPU, GPU, 모니터 측정 결과 조회
@router.get("/api/genrank/results")
async def get_results(part: str = "cpu"):
    slug = QUESTIONS.get(part)

    if not slug:
        raise HTTPException(
            422, "지원하지 않는 부품"
        )

    return await results(slug)
