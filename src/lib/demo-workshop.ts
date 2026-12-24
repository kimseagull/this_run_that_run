import { DEMO_PROGRAMS, PART_KINDS, PART_LABELS, findPart, type PartKind } from "./demo-data";
import { isBudget } from "./demo-budget";

// 이 타입은 프론트엔드 시뮬레이터 내부 상태이며 백엔드 API 계약이 아닙니다.
export type VideoCable = "HDMI" | "DP" | "USB-C";
export type Connections = { video: VideoCable | null };
export type Workshop = { name: string; budgetWon: number | null; parts: Partial<Record<PartKind, string>>; connections: Connections; installed: string[]; existingGb: number; booted: boolean };
export type SavedPc = { id: string; schemaVersion: 1; savedAt: string; workshop: Workshop };
export type ReportRow = { id: string; title: string; status: "ok" | "warning" | "error"; label: string; reason: string; href: string; action: string };
export const emptyWorkshop = (): Workshop => ({ name: "나의 컴퓨터", budgetWon: null, parts: {}, connections: { video: null }, installed: [], existingGb: 80, booted: false });
export const exampleParts: Workshop["parts"] = { cpu: "cpu-a", board: "board-a", gpu: "gpu-a", ram: "ram-a", ssd: "ssd-a", psu: "psu-a", case: "case-a" };
export function storageOf(workshop: Workshop) {
  const total = findPart(workshop.parts.ssd)?.capacity ?? 0;
  const installed = DEMO_PROGRAMS.filter((p) => workshop.installed.includes(p.id)).reduce((sum, p) => sum + p.spaceGb, 0);
  return { total, installed, existing: workshop.existingGb, available: total - workshop.existingGb - installed };
}
export function assemblyIssues(workshop: Workshop): string[] {
  const issues: string[] = [];
  const missing = PART_KINDS.filter((kind) => !findPart(workshop.parts[kind]));
  if (missing.length) issues.push(`선택하지 않은 부품: ${missing.map((kind) => PART_LABELS[kind]).join(", ")}`);
  const cpu = findPart(workshop.parts.cpu);
  const board = findPart(workshop.parts.board);
  const ram = findPart(workshop.parts.ram);
  if (cpu && board && cpu.socket !== board.socket) issues.push("CPU와 메인보드의 예시 소켓이 다릅니다.");
  if (board && ram && board.memoryType !== ram.memoryType) issues.push("메모리와 메인보드의 DDR 규격이 다릅니다.");
  return issues;
}
export function powerOf(workshop: Workshop) {
  const needed = (findPart(workshop.parts.cpu)?.watts ?? 0) + (findPart(workshop.parts.gpu)?.watts ?? 0) + 80;
  const supplied = findPart(workshop.parts.psu)?.watts ?? 0;
  return { needed, supplied, enough: supplied >= needed };
}
export function bootIssues(workshop: Workshop) {
  const issues = assemblyIssues(workshop);
  if (!powerOf(workshop).enough) issues.push("예시 전력 조건을 충족하지 않습니다.");
  if (!workshop.connections.video) issues.push("모니터 영상 케이블을 연결해 주세요.");
  if (workshop.connections.video === "USB-C") issues.push("이 예시 GPU는 USB-C 영상 출력을 지원하지 않습니다.");
  return issues;
}
export function installDecision(workshop: Workshop, id: string) {
  const program = DEMO_PROGRAMS.find((p) => p.id === id);
  if (!program) return "등록되지 않은 예시 프로그램입니다.";
  if (workshop.installed.includes(id)) return "이미 가상 설치한 프로그램입니다.";
  if (!workshop.booted || bootIssues(workshop).length) return "기기 연결 화면에서 가상 부팅을 먼저 진행해 주세요.";
  if (storageOf(workshop).available < program.spaceGb) return "저장공간이 부족합니다. 프로그램을 제거하거나 SSD를 변경해 주세요.";
  return null;
}
export function reportOf(workshop: Workshop): ReportRow[] {
  const issues = assemblyIssues(workshop);
  const connected = workshop.connections.video === "HDMI" || workshop.connections.video === "DP";
  const storage = storageOf(workshop);
  const power = powerOf(workshop);
  const programIssue = DEMO_PROGRAMS.filter((p) => workshop.installed.includes(p.id)).some((p) => (findPart(workshop.parts.ram)?.ramGb ?? 0) < p.ramGb || (findPart(workshop.parts.gpu)?.vramGb ?? 0) < p.vramGb);
  return [
    { id: "parts", title: "부품 호환성", status: issues.length ? "error" : "warning", label: issues.length ? "구성 수정 필요" : "공식 사양 확인 필요", reason: issues.length ? issues.join("\n") : "예시 소켓·DDR 규칙은 충족했습니다. 실제 제품 식별, 케이스 치수, 쿨러, BIOS 등 공식 근거가 없어 전체 호환성을 확정하지 않습니다.", href: "/build", action: "구성 수정" },
    { id: "connections", title: "기기 연결", status: connected ? "ok" : "error", label: connected ? "문제 없음 · 예시" : "모니터 영상 확인 필요", reason: connected ? "선택한 예시 모니터의 영상 연결이 완료됐습니다. 실제 기기나 케이블 성능 진단이 아닙니다." : "본체와 모니터의 영상 포트·케이블을 확인해 주세요.", href: "/desk", action: "연결 수정" },
    { id: "power", title: "전력 조건", status: !workshop.parts.psu ? "warning" : power.enough ? "ok" : "error", label: !workshop.parts.psu ? "확인 필요" : power.enough ? "예시 조건 충족" : "전력 부족", reason: `예시 CPU + GPU + 기타 80W 가정: ${power.needed}W / 선택한 파워: ${power.supplied}W. 실제 피크 전력·커넥터·정격 검증은 별도입니다.`, href: "/build", action: "파워 확인" },
    { id: "storage", title: "저장공간", status: !storage.total ? "warning" : storage.available < 0 ? "error" : "ok", label: !storage.total ? "SSD 선택 필요" : storage.available < 0 ? "용량 부족" : `${storage.available}GB 사용 가능 · 예시`, reason: `계획 용량 ${storage.total}GB − 시스템·기존 파일 ${storage.existing}GB(사용자 가정) − 프로그램 계획 ${storage.installed}GB. 모든 용량은 십진 GB이며 설치 중 임시 공간은 미확인입니다.`, href: "/desktop", action: "공간 수정" },
    { id: "programs", title: "프로그램 요구 사양", status: programIssue ? "error" : "warning", label: !workshop.installed.length ? "설치 계획 없음" : programIssue ? "예시 요구 조건 미달" : "공식 요구 사양 확인 필요", reason: programIssue ? "설치한 프로그램의 예시 RAM 또는 VRAM 조건이 미달입니다. 설치 가능 여부와 실행 가능 여부는 다릅니다." : "화면의 설치 용량·RAM·VRAM은 임의의 체험용 값입니다. 버전별 공식 CPU·GPU·OS·사양 자료가 없어 실제 실행 가능 여부는 미확인입니다.", href: "/desktop", action: "프로그램 확인" },
    { id: "ai", title: "AI 추천 정보", status: "warning", label: "실제 데이터 미연결", reason: "GenRank API를 연결하지 않았습니다. 추천 목록과 설명은 로컬 예시이며 실제 AI 답변·측정 주·공식 추천 근거가 아닙니다.", href: "/recommendations", action: "추천 확인" },
  ];
}
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
export function parseWorkshop(value: unknown): Workshop | null {
  if (!isRecord(value) || typeof value.name !== "string" || !isRecord(value.parts) || !isRecord(value.connections) || !Array.isArray(value.installed)) return null;
  const parts: Workshop["parts"] = {};
  for (const kind of PART_KINDS) {
    const id = value.parts[kind];
    if (id !== undefined && (typeof id !== "string" || findPart(id)?.kind !== kind)) return null;
    if (typeof id === "string") parts[kind] = id;
  }
  const c = value.connections;
  if (c.video !== null && !["HDMI", "DP", "USB-C"].includes(String(c.video))) return null;
  if (typeof value.existingGb !== "number" || !Number.isFinite(value.existingGb) || value.existingGb < 0 || value.existingGb > 100000) return null;
  if (value.installed.some((id) => typeof id !== "string" || !DEMO_PROGRAMS.some((p) => p.id === id))) return null;
  const result: Workshop = { name: value.name.slice(0, 60).trim() || "나의 컴퓨터", budgetWon: isBudget(value.budgetWon) ? value.budgetWon : null, parts, connections: { video: c.video as VideoCable | null }, installed: [...new Set(value.installed as string[])], existingGb: value.existingGb, booted: false };
  result.booted = value.booted === true && bootIssues(result).length === 0;
  return result;
}
export function parseSaved(value: unknown): SavedPc | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || typeof value.id !== "string" || typeof value.savedAt !== "string" || !Number.isFinite(Date.parse(value.savedAt))) return null;
  const workshop = parseWorkshop(value.workshop);
  return workshop ? { id: value.id, schemaVersion: 1, savedAt: value.savedAt, workshop } : null;
}
export function restoreData(value: unknown) {
  if (!isRecord(value)) return { current: emptyWorkshop(), saved: [] as SavedPc[], activeId: null as string | null };
  const saved = Array.isArray(value.saved) ? value.saved.map(parseSaved).filter((v): v is SavedPc => v !== null) : [];
  const unique = saved.filter((pc, i) => saved.findIndex((other) => other.id === pc.id) === i);
  return { current: parseWorkshop(value.current) ?? emptyWorkshop(), saved: unique, activeId: typeof value.activeId === "string" && unique.some((pc) => pc.id === value.activeId) ? value.activeId : null };
}
