# 이돌저돌 초기 세팅 계획

## 확인한 상태
- 기존 작업 폴더에는 기획 문서, API 확인 스크립트, 환경변수 예제만 있고 Next.js 앱은 없습니다.
- 기존 Git 저장소는 master 브랜치이며 커밋과 원격 저장소가 없습니다.
- C:\project\Front는 Corner-Web-Project의 별도 Vite 프로젝트입니다. 변경하지 않습니다.
- Node.js v24.15.0, npm 11.12.1, Git 2.52.0, VS Code가 설치되어 있습니다.
- 작업 경로는 C:\idoljeodol입니다. 이 폴더에는 아직 앱 설치나 Git 초기화를 하지 않았습니다.

## 초기화 방법
기존 팀 GitHub 저장소 주소를 확인한 뒤 해당 저장소를 기준으로 작업합니다. 백엔드 팀원이 이미 파일을 올렸다면 먼저 가져와서 기존 구조를 확인합니다. 프론트엔드 전용 저장소를 새로 만들지 않습니다.

앱이 없는 경우 Next.js App Router + TypeScript + Tailwind CSS + ESLint + src 디렉터리 + @/* 별칭으로 초기화합니다. 실제 설치 시 공식 문서와 패키지 호환성을 확인하고 package-lock.json을 기록합니다.

## 패키지 도입 시점
- 초기: next, react, react-dom, typescript, tailwindcss, ESLint 및 필요한 타입 패키지 — 페이지와 반응형 스타일, 정적 검증.
- 조립: zustand — 단계 간 구성 유지와 LocalStorage 저장.
- 조립 인터랙션: dnd-kit — 클릭 장착을 먼저 제공한 뒤 드래그 보조 기능 도입.
- 애니메이션: motion — 실제 전환 연출이 필요할 때 도입하고 동작 줄이기 설정 지원.
- 규칙 구현: vitest — 저장공간 계산, 중복 설치, 제거 복원 등 계산 로직 검증.

## 생성 예정 구조
src/app/layout.tsx, page.tsx, globals.css
src/app/recommendations/page.tsx
src/app/build/page.tsx
src/app/desk/page.tsx
src/app/desktop/page.tsx
src/app/results/page.tsx
src/app/my-pc/page.tsx
src/components/ui/, layout/, recommendations/, build/, desk/, desktop/, results/
src/stores/workspace-store.ts
src/types/, src/lib/, public/illustrations/, data/, tests/
AGENTS.md, README.md, .env.example, .gitignore, package.json

src/app/api와 src/lib/server는 백엔드 담당 영역으로 두며 임의 구현하지 않습니다. 공통 타입은 팀과 합의한 뒤 작성합니다.

## 이번 구현 순서
1. 기존 팀 저장소와 통합하여 공통 프로젝트 초기화.
2. 사용자가 보낸 메인 이미지 기준으로 헤더, 메인 카피, 두 버튼, 컴퓨터 SVG, 하단 4단계 구현.
3. PC 및 모바일에서 레이아웃, 키보드 초점, 버튼 이동을 실제 브라우저로 확인.
4. 이후 사용자가 보내는 화면 자료에 따라 페이지별로 순차 구현.
5. 조립, 연결, 설치 상태와 저장 기능 구현 후 실제 API로 교체.

다른 페이지가 완성되기 전에는 버튼이 동작하는 것처럼 표시하거나 가짜 검증 결과를 제시하지 않습니다. Mock 데이터는 실제 추천과 명확히 구분합니다.

## 백엔드 팀과 합의할 사항
- 팀 GitHub 저장소 주소, 기본 브랜치, 협업 브랜치 규칙 및 현재 작업 상태.
- 제품과 프로그램 식별자, 단위, 필수/선택 필드, 데이터 확인일과 출처.
- API 경로, 요청/응답, 로딩·빈 결과·오류 형식.
- 문제 없음 / 주의 / 불가 / 확인 필요의 판정 책임과 근거.
- GenRank 키 서버 보관, 수집 주기, API 검증 이후 지원 범위.
- GB/GiB, 설치 계획 용량, 기존 파일, 임시 공간의 계산 기준.

커밋, 푸시, 병합, 배포는 진행하지 않았습니다.
