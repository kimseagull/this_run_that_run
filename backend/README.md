# 이돌저돌 Backend

FastAPI 기반 백엔드 전용 MVP. 프론트엔드는 별도 저장소 또는 팀 프로젝트에서 구현합니다.

## Windows / VS Code 실행
Python 3.11 이상 권장. VS Code에서 이 폴더를 열고 PowerShell 터미널에서 실행:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

.env에 본인의 새 GenRank API 키 입력. 키가 없더라도 다른 기능은 테스트 가능.
Swagger: http://127.0.0.1:8000/docs

## API 계약 (초안)
| Method | Path | 설명 |
|---|---|---|
| GET | /health | 서버 상태 |
| GET | /api/catalog | 부품, 프로그램, 케이블 목록 |
| GET | /api/genrank?q=computer | GenRank 카테고리 검색, 출처 및 원본 응답 |
| POST | /api/check | 구성 호환성, 부팅, 프로그램 실행 조건, 용량 및 가격 검사 |
| GET | /api/recommend?budget=2000000 | 예산(원) 내 호환 구성 추천 |
| POST | /api/builds | 구성 저장 및 공유 ID 발급 |
| GET | /api/builds/{token} | 공유 ID로 구성 조회 |

POST 요청 예시:
```json
{"parts":{"cpu":"c1","board":"b1","ram":"r1","gpu":"g1","ssd":"s1","psu":"p1","case":"k2","cooler":"f1"},"cables":["power","display","board_power","cpu_power","gpu_power"],"programs":["game"]}
```
프론트는 부품 선택 및 연결 상태가 변경되면 전체 구성 JSON을 /api/check 에 전송합니다. 결과의 errors, missing_cables, boot, ram, vram, disk, used, remaining, programs를 화면에 표시합니다. 공유 링크는 프론트가 저장 응답 id를 이용해 구성합니다. CORS_ORIGINS에 실제 프론트 origin을 쉼표로 구분하여 설정합니다. CORS는 인증 수단이 아닙니다.

## 테스트
```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

## 제한 및 후속 작업
- 부품, 가격, 프로그램 요구사항은 가상 데이터이며 실제 제조사 공식 사양이 아닙니다.
- GenRank는 현재 categories 검색만 연동합니다. 브랜드 순위, AI 답변 및 공식 사양 비교는 API 계약 확인 후 추가해야 합니다. 응답에 GenRank.com 출처를 유지하고 프론트에도 표시해야 합니다.
- 캐시와 분당 호출 제한은 단일 프로세스 메모리 기반입니다. 실제 API 호출 및 일/월 할당량 검증은 미완료입니다.
- 케이블은 연결 상태 ID 목록으로 처리합니다. 포트별 물리 호환성 및 허브/충전기 모델링은 추가 필요합니다.
- 프로그램 실행은 단순 사양 비교입니다. 최소/권장 구분, 동시 실행, 실제 성능 검증은 미완료입니다.
- 저장은 공유 ID 기반이며 로그인, 삭제, 사용자별 접근 제어는 없습니다. 민감한 데이터를 저장하지 마세요.
- 공개 배포 전 인증, 요청 제한, 영구 저장소, HTTPS, 오류 로깅 등을 추가하세요. SEO와 이미지 생성은 프론트 담당자와 협의하세요.
- 기존 팀 저장소 구조 및 API 계약을 확인하지 않은 독립 초안입니다.

## Git
.env, .venv, SQLite DB는 업로드하지 않습니다. 팀 저장소의 별도 브랜치에서 기존 파일과 충돌 여부를 확인한 뒤 커밋하세요.
