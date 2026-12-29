import { PART_KINDS, PART_LABELS, findPart, DEMO_PROGRAMS } from "./demo-data";
import { reportOf, type Workshop } from "./demo-workshop";
import { budgetOf, formatWon } from "./demo-budget";

export async function downloadReport(workshop: Workshop) {
  const canvas = document.createElement("canvas");
  canvas.width = 1440; canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이미지 생성을 지원하지 않는 브라우저입니다.");
  await document.fonts.ready;
  ctx.fillStyle = "#F7F5EF"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = "top";
  const text = (value: string, y: number, size = 26, color = "#242722") => { ctx.fillStyle = color; ctx.font = `${size >= 36 ? "700" : "400"} ${size}px 'Malgun Gothic', sans-serif`; ctx.fillText(value, 72, y, 1296); };
  text("이돌저돌 · 컴퓨터 구성 기록", 60, 46); text(workshop.name, 132, 36);
  text("체험용 예시 · 실제 AI 추천 / 공식 사양 / 실행 검증이 아닙니다.", 196, 25, "#8A5A12");
  PART_KINDS.forEach((kind, i) => text(`${PART_LABELS[kind]}    ${findPart(workshop.parts[kind])?.name ?? "미선택"}`, 266 + i * 48));
  text("검사 결과", 652, 36);
  reportOf(workshop).forEach((row, i) => { text(`${row.title}    ${row.label}`, 718 + i * 65, 28, row.status === "error" ? "#B23332" : row.status === "warning" ? "#8A5A12" : "#2F694E"); });
  text("설치 계획", 1160, 36); const names = DEMO_PROGRAMS.filter((p) => workshop.installed.includes(p.id)).map((p) => p.name).join(", "); text(names || "설치한 프로그램 없음", 1220);
  const cost = budgetOf(workshop);
  text(`예산 ${workshop.budgetWon === null ? "미설정" : formatWon(workshop.budgetWon)} / 부품 합계 ${formatWon(cost.total)}${cost.unknown ? " + 미확인 금액" : ""} (예시 가격)`, 1280, 24, cost.overBudget ? "#B23332" : "#686C62");
  text("저장공간은 십진 GB 가정입니다. 설치 중 임시 공간은 미확인입니다.", 1340, 23, "#686C62");
  text("공식 출처가 없는 항목은 확인이 필요합니다. 실제 구매 전 사양을 확인하세요.", 1384, 23, "#686C62");
  text(new Date().toLocaleString("ko-KR"), 1490, 22, "#686C62");
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("이미지를 생성하지 못했습니다.")), "image/png"));
  const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "idoljeodol-configuration.png"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
}
