# 이돌저돌 작업 규칙

- Next.js App Router, React, TypeScript, Tailwind CSS를 사용합니다.
- 화면은 사용자 제공 이미지와 docs/FRONTEND_REQUEST.md를 기준으로 구현합니다.
- 현재 범위는 메인과 AI 추천, 조립, 연결, 데스크톱, 결과, 내 컴퓨터의 로컬 예시 흐름입니다.
- 이미지 하단 가운데의 아래 화살표 및 프레젠테이션 이전·다음 컨트롤은 웹 UI에 넣지 않습니다.
- src/app/api와 src/lib/server는 백엔드 팀 담당입니다. 승인 없이 구현하지 않습니다.
- src/lib/demo-data.ts와 demo-workshop.ts는 프론트엔드 전용 예시이며 공통 API 계약이 아닙니다.
- 공통 타입과 API 계약은 팀과 합의합니다. GenRank 응답을 임의로 확정하지 않습니다.
- Mock 데이터와 가상 검증을 실제 추천·측정 결과로 표시하지 않습니다.
- 비밀키는 출력하거나 커밋하지 않습니다.
- 기존 팀원 파일을 삭제하거나 덮어쓰지 않습니다.
- 사용자의 지시 없이 커밋, 푸시, 병합, 배포하지 않습니다.
- 변경 후 npm run lint, npm run typecheck, npm test, npm run build를 확인합니다.
- UI는 PC 및 모바일 브라우저에서 확인하고 키보드 조작과 동작 줄이기 설정을 지원합니다.
- 상태는 Zustand로 관리하고 브라우저 저장 데이터는 복원 시 검증합니다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
