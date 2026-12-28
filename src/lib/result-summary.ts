import type { ReportRow } from "./demo-workshop";

const NEXT_LABELS: Record<string, string> = {
  parts: "부품 구성 확인", connections: "모니터 영상 연결", power: "파워 용량 확인",
  storage: "저장공간 확인", programs: "프로그램 설치 계획 확인", ai: "추천 데이터 연결 상태 확인",
};

export function summarizeResults(rows: ReportRow[]) {
  const errors = rows.filter((row) => row.status === "error");
  const official = rows.filter((row) => row.status === "warning" && (row.id === "parts" || row.id === "programs") && row.label.includes("공식"));
  const other = rows.filter((row) => row.status === "warning" && !official.includes(row));
  const pieces = errors.map((row) => row.id === "connections" ? "영상 연결 1개 미완료" : `${row.title}: ${row.label}`);
  if (official.length) pieces.push(`공식 사양 ${official.length}개 확인 필요: ${official.map((row) => row.title).join(", ")}`);
  pieces.push(...other.map((row) => `${row.title}: ${row.label}`));
  const next = errors[0] ?? official[0] ?? other[0] ?? null;
  return { text: pieces.join(" · ") || "현재 예시 검사 조건을 충족했어요", next, nextLabel: next ? NEXT_LABELS[next.id] ?? next.action : "", errors, official, other, ordered: [...errors, ...official, ...other, ...rows.filter((row) => row.status === "ok")] };
}
