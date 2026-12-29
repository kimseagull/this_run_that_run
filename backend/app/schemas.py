"""기존 Build 계약 + 백엔드 2에서 사용하는 선택적 확장 필드."""
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field

class Connection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source: str = Field(min_length=1, max_length=80)
    source_port: str = Field(min_length=1, max_length=80)
    target: str = Field(min_length=1, max_length=80)
    target_port: str = Field(min_length=1, max_length=80)
    cable: str = Field(min_length=1, max_length=40)

class Claim(BaseModel):
    """AI 답변에서 추출한 구조화된 주장. 모델/점수 단위는 카탈로그와 같아야 함."""
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    part: str = Field(min_length=1, max_length=30)
    field: str = Field(min_length=1, max_length=40)
    operator: Literal["eq", "gte", "lte"] = "eq"
    expected: str | int | float | bool
    part_id: str | None = Field(default=None,max_length=80)
    text: str | None = Field(default=None,max_length=500)

ID = Annotated[str, Field(min_length=1,max_length=80)]

class Build(BaseModel):
    parts: dict[ID,ID] = Field(default_factory=dict,max_length=8)
    cables: list[ID] = Field(default_factory=list,max_length=7)
    programs: list[ID] = Field(default_factory=list,max_length=2)
    # None이면 기존 방식대로 cables ID 목록을 검사한다.
    connections: list[Connection] | None = Field(default=None,max_length=32)
    peripherals: dict[ID,ID] | None = Field(default=None,max_length=12)
    existing_used_gb: int | None = Field(default=None,ge=0,le=1000000)
    budget: int | None = Field(default=None,ge=0,le=100000000)
    ai_claims: list[Claim] | None = Field(default=None,max_length=20)
