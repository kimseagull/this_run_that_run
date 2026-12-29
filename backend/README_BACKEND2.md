# 이돌저돌 — 백엔드 2 개발본

## 1. 팀 저장소에 합칠 때

친구가 준 FastAPI 코드와 README의 경로(`app.main:app`)에 맞춰 복원했다.
이 변경본은 아래 8개 구현 파일과 추가 테스트/문서만 포함한다. 팀 저장소의 프로젝트 루트
(`requirements.txt`와 `app/` 폴더가 있는 곳)에 상대 경로 그대로 복사한다.
기존에 있던 4개 파일은 교체하고 나머지는 추가한다. Git에서 변경 사항을 확인한 뒤 커밋한다.

| 상대 경로 | 작업 | 담당 기능 |
|---|---|---|
| app/schemas.py | 수정 | 기존 Build 입력에 선택적 포트/예산/AI 주장 필드 추가 |
| app/services/simulation.py | 수정 | 호환성, 소비전력, 스토리지, 프로그램 사양, 부팅, 종합 검증 |
| app/services/spec_extensions.py | 추가 | 기존 카탈로그 ID에 대응하는 시연용 포트/규격/권장 사양 확장값 |
| app/services/connections.py | 추가 | 포트 방향, 커넥터, 프로토콜, 중복 점유, 허브 연결 검사 |
| app/services/ai_verification.py | 추가 | 구조화 AI 추천 주장 비교 |
| app/services/recommendations.py | 추가 | 예산 내 구성 검색, 대체 구성 탐색 및 재검증 |
| app/routers/pc.py | 수정 | 기존 API 유지, 포트/대체/AI 비교 API 추가 |
| app/routers/builds.py | 수정 | SQLite 구성 및 검증 결과 스냅샷, 공유 이미지 |
| tests/test_backend2.py | 추가 | 백엔드 2 회귀·예외 테스트 |
| README_BACKEND2.md | 추가 | 실행, 연동, 테스트 가이드 |
| examples/backend2_check.json | 추가 | 기존 형식에 추가 필드를 사용하는 요청 예시 |
| examples/backend2_connections.json | 추가 | 물리 포트 연결 요청 예시 |

원본 `app/main.py`, `app/catalog.py`, `app/routers/genrank.py`,
`requirements.txt`, `tests/test_api.py`, 기존 README는 변경하지 않았다.
별도 사용자 프론트엔드나 외부 GenRank API 연동 코드는 구현하지 않았다.
`backend2_runnable.zip`은 친구가 전달한 원본 코드까지 함께 배치한 독립 실행 확인용이다.
팀 저장소에는 `backend2_changes.zip`의 내용만 합치는 것을 권장한다.

## 2. VS Code에서 실행하기 (Windows)

Python 3.11 이상 설치 필요. Node.js/npm은 이 백엔드에 필요하지 않다.
압축을 푼 후 `app` 및 `requirements.txt`가 있는 폴더를 VS Code로 열고,
터미널(PowerShell)에 아래 순서로 입력한다.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

- 브라우저: http://127.0.0.1:8000/docs
- Swagger에서 POST /api/check → Try it out → 요청 예시 붙여넣기 → Execute.
- 서버 종료: 터미널에서 Ctrl+C.
- py 명령이 없으면 Python을 먼저 설치한다. python 명령이 된다면 위 첫 줄을
  `python -m venv .venv`로 실행한다.
- GenRank API 키는 네 담당 검증 API를 실행하는 데 필요하지 않다.
- 실제 GenRank 호출은 백엔드 1이 관리한다. 실제 키를 GitHub나 공유 파일에 올리지 않는다.

## 3. API 계약 (기존 키 유지)

| 메서드 | 경로 | 기능 |
|---|---|---|
| GET | /health | 서버 상태(기존) |
| GET | /api/catalog | 친구의 원본 부품/케이블/프로그램 목록(기존) |
| GET | /api/ports | 포트/케이블 세부 형식 및 시연용 권장 사양 |
| POST | /api/check | 종합 검증 |
| GET | /api/recommend?budget=2000000 | 예산 내 호환 본체 구성 |
| POST | /api/alternatives?limit=5 | 문제를 해결하는 대체 구성들 |
| POST | /api/compare-ai | AI 구조화 주장과 선택한 부품 카탈로그 비교 |
| POST | /api/builds | 구성 및 결과 스냅샷 저장, 공유 ID 발급 |
| GET | /api/builds/{token} | 기존과 동일한 구성 JSON |
| GET | /api/builds/{token}/result | 구성 + 저장 당시 검증 결과 |
| GET | /api/builds/{token}/image | 검증 요약 SVG 이미지 다운로드 |

기존 요청 형식:

```json
{"parts":{"cpu":"c1","board":"b1","ram":"r1","gpu":"g1","ssd":"s1","psu":"p1","case":"k2","cooler":"f1"},"cables":["power","display","board_power","cpu_power","gpu_power"],"programs":["game"]}
```

기존 `errors`, `missing_cables`, `boot`, `watts`, `required_watts`, `price`,
`ram`, `vram`, `disk`, `used`, `remaining`, `programs` 키는 유지한다.
`programs` 배열은 중복을 제거하고 요청 순서대로 설치를 시뮬레이션한다(기존 정렬 대신).
새 결과 항목:

| 결과 | 프론트 처리 |
|---|---|
| status | pass / fail / incomplete (시연 데이터 기반) |
| hardware_compatible, hardware_issues | 오류 코드, 대상 부품, 오류/경고 메시지 |
| power | 부품별 예상 소비전력, 25% 여유 기준 권장 용량, 정격, 여유 |
| cable_validation | 연결 방식, 연결별 성공/실패, 누락 케이블 |
| storage | OS 예약 40GB, 기존 사용량, 설치 요청량, 설치 후 실제 잔여량 |
| programs[] | minimum_checks, recommended_checks, 부족 항목, installed, runnable |
| actual_specs | CPU/GPU 예시 점수와 RAM/VRAM GB 값 |
| selected_parts | 부품 ID와 이름 |
| budget | 총 본체 가격, 예산 충족 여부, 잔액 |
| ai_verification, ai_verification_status | 주장별 비교 결과 및 자료 검증 수준 |

### 케이블 방식

기존 `cables`만 보내면 기존 연결 표식 방식이다. 새 포트 검증을 하려면
`connections` 배열을 보내며, 이 경우 기존 cables 목록은 실제 포트 연결 대신 사용하지 않는다.
각 연결의 source/target은 부품 카테고리 ID(cpu, board, gpu, psu 등),
outlet, 혹은 peripherals에 지정한 주변기기 인스턴스 이름이다.
포트 ID는 /api/ports와 예시 JSON 확인. 같은 포트를 두 번 사용할 수 없다.
GPU 보조전원 2개가 필요한 경우 두 케이블 모두 연결되어야 한다.
모니터 연결은 기존 부팅 연출 요구를 유지하기 위해 필수로 처리하며 키보드/마우스는 선택.
잘못된 주변기기 추가 연결은 종합검증 fail이지만 필수 전원/모니터가 모두 연결되어 있으면
boot는 성공할 수 있다. 충전기는 전원 공급이 이미 된 시연 장치로 간주한다.

### AI 추천 비교

`ai_claims`의 part는 카테고리, 선택적 part_id는 비교할 제품 ID,
field는 원본 카탈로그 필드명, expected는 AI 추천 답변에서 추출한 값이다.
operator는 eq(같음), gte(이상), lte(이하) 중 하나.
예: GPU VRAM이 16GB 이상이어야 한다는 주장은
`{"part":"gpu","field":"vram","operator":"gte","expected":16}`.
선택 부품의 카탈로그 값이 8이면 mismatch, 해당 데이터가 없으면 unknown.
시연용 값은 demo_or_unverified이며 실제 제조사 검증이라고 표시하지 않는다.
백엔드 1의 실제 제품 스펙 수집기로부터 source_type="manufacturer",
source_url 등 공식 출처가 포함된 카탈로그를 전달받으면 출처를 표시할 수 있다.
코드가 URL 원문을 확인하거나 GenRank 원문에서 자동으로 주장을 추출하지는 않는다.
official_verified는 독립 원문 확인이 없는 한 false로 유지된다.
AI 주장 비교가 불일치면 종합 status는 fail, 일치해도 출처가 미검증이면 incomplete.
이 결과는 하드웨어 부팅 판정과 별개다.

### 대체 추천

모든 후보의 전체 호환성, PSU, 공간, 프로그램 최소사양, 예산 및 현재 포트 관계를
다시 검사한다. 해결되지 않는 문제나 새 연결 누락을 일으키는 후보를 제외한다.
유효 후보는 변경 부품 수가 적은 순, 총 가격이 낮은 순이다.
현재 케이블이 누락된 경우 부품이 맞더라도 boot가 false일 수 있다.
현재 데이터는 CPU c2에 맞는 DDR4 32GB RAM이 없으므로 예시 편집 프로그램의
최소 사양을 완전히 충족하는 구성이 없다. 이때 alternatives: []를 반환하는 것이 정상이다.
기존 예산 추천은 CPU/GPU 예시 점수와 RAM/VRAM 수치 합을 이용한 기존 정책을 유지한다.
예산은 본체 부품만 포함. 조합이 50,000개를 초과하면 무작정 검색하지 않고 503을 반환한다.

### 저장 및 공유

POST /api/builds에 검증 요청 JSON을 보내면 {"id":"..."} 응답.
프론트가 공유 페이지를 구현할 때 id를 사용한다. 기존 DB의 builds 테이블을 유지하며
build_results 테이블을 추가하여 신규 저장 시 검증 결과를 같은 트랜잭션으로 저장한다.
과거 저장 건의 결과는 저장 당시 데이터가 없으므로 재검증하고 snapshot:false로 표시한다.
이미지 API는 SVG 요약(제품명/가격/전력/실행 가능 여부)을 다운로드할 수 있다.
로그인/삭제/권한 및 영구 배포용 저장소는 없다. ID를 아는 사람이 구성에 접근할 수 있으므로
개인정보/민감 정보 입력 금지. 공개 배포용 인증/제한/HTTPS는 별도 구현 필요.

### 예외 처리

- 422: 잘못된 카테고리/케이블/프로그램 ID, 잘못된 숫자 등 입력 오류
- 잘못된 부품 ID나 미장착은 시뮬레이션을 계속할 수 있도록 hardware_issues에 표시(200)
- 404: 추천 예산에 맞는 조합 또는 공유 ID 없음
- 503: DB 접근 실패, 대규모 카탈로그 조합 제한
- 실제 호환/성능 실패는 통신 오류가 아니라 정상 검증 결과(200)

## 4. 테스트

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

개발 환경에서 친구의 기존 7개 테스트 및 추가 33개 테스트, 총 40개 통과.
HTTP TestClient로 API를 호출했다. GenRank 외부 실호출은 수행하지 않았다.
실제 테스트 환경의 FastAPI/Starlette 및 AnyIO에 라이브러리 Deprecation 경고 2개가 있었다.
테스트는 통과했다.

검증 항목: CPU/메인보드, RAM 슬롯/세대, GPU 및 보드 크기, PSU 용량/보조 전원,
용량 경계값/순차 설치/중복 설치, 최소/권장 사양, 방향/포트 중복/프로토콜/허브,
대체 추천/예산, AI 주장 일치/불일치/미확인, 입력 422, DB 저장/이미지/기존 DB/오류.

## 5. 실제 서비스 연결 전 제한

- 기존 부품/프로그램/가격 데이터는 예시(가상)이다. 새 포트와 권장 요구 사양도 가상이다.
- CPU/GPU 점수 비교는 같은 벤치마크 기준의 점수라는 전제가 필요하다.
- 실제 모델은 BIOS 지원, PCIe 세대/레인, 슬롯 공유, 전력 한계/피크,
  청구 전력, 냉각, 케이블 길이, 모니터 해상도/주사율, USB-PD 협상 등을 추가해야 한다.
- 현재 SSD 1개/RAM 제품 키트 1개/GPU 1개 등 기존 모델 구조를 유지한다.
  개별 저장 장치별 설치, OS/드라이버/동시 실행/FPS 검증은 포함하지 않는다.
- GenRank 추천 원문/제품 ID 매핑 및 제조사 공식 데이터 연동은 백엔드 1과 자료 형식 협의 필요.
- 공유 SVG 파일은 요약용이며 PNG 전환이나 공유 페이지 UI는 포함하지 않는다.
- 팀 저장소 원본 ZIP 대신 개별 파일만 받았으므로 실제 Git 경로나 추가적인 미전달 코드는 확인하지 못했다.

## 6. GitHub 적용

팀 프로젝트의 최신 브랜치에서 별도 브랜치를 만들고 변경본 파일을 덮어쓴다.
`git status`, `git diff`를 통해 팀원 담당 파일이 바뀌지 않았는지 먼저 확인한다.
새 파일도 포함해 커밋한다. .env, .venv, builds.db를 올리지 않는다.
