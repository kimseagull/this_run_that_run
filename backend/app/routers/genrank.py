
from fastapi import APIRouter, HTTPException, Query

from app.services.genrank import (
    fetch_genrank,
    CATEGORIES,
    QUESTIONS,
)

router = APIRouter(tags=["GenRank"])


@router.get("/api/genrank")
async def genrank(
    q: str = Query("computer", min_length=2, max_length=100)
):
    q = q.strip().lower()

    if len(q) < 2:
        raise HTTPException(422, "검색어 2글자 이상")

    return await fetch_genrank(
        "categories",
        {"language": "ko", "q": q, "limit": 10},
    )


@router.get("/api/genrank/questions")
async def get_questions(category: str = "gaming"):
    category_key = CATEGORIES.get(category)

    if not category_key:
        raise HTTPException(422, "지원하지 않는 카테고리")

    return await fetch_genrank(
        f"categories/{category_key}/questions",
        {"language": "ko"},
    )


@router.get("/api/genrank/rankings")
async def get_rankings(
    category: str = "gaming",
    limit: int = Query(20, ge=1, le=100),
):
    category_key = CATEGORIES.get(category)

    if not category_key:
        raise HTTPException(422, "지원하지 않는 카테고리")

    return await fetch_genrank(
        f"categories/{category_key}/rankings",
        {"language": "ko", "limit": limit},
    )


@router.get("/api/genrank/results")
async def get_results(part: str = "cpu"):
    slug = QUESTIONS.get(part)

    if not slug:
        raise HTTPException(422, "지원하지 않는 부품")

    return await fetch_genrank(
        f"questions/{slug}/results",
        {"language": "ko"},
    )


